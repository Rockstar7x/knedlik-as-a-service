import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { cache } from 'react';

import { type GeneratedPlan, normalizeIngredientName } from '@/lib/ai';
import { requireUser } from '@/lib/auth/dal';
import { MEAL_COLUMNS, toMeal } from '@/lib/data/meals';
import { mealPlansTag, mealPlanTag } from '@/lib/data/tags';
import { type Meal } from '@/lib/meals';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { isId } from '@/lib/validation/ids';
import { type PreferencesInput } from '@/lib/validation/preferences';

export type MealPlanSummaryDTO = {
	id: string;
	weekStart: string;
	note: string | null;
	mealCount: number;
};

export type MealPlanDTO = {
	id: string;
	weekStart: string;
	meals: Meal[];
};

export class PlanExistsError extends Error {}

async function getMealPlansByUserId(
	userId: string
): Promise<MealPlanSummaryDTO[]> {
	'use cache';
	cacheTag(mealPlansTag(userId));
	cacheLife('hours');

	const supabase = createAdminClient();
	const { data, error } = await supabase
		.from('meal_plans')
		.select('id, week_start, note, meals(count)')
		.eq('user_id', userId)
		.order('week_start', { ascending: false });
	if (error) throw new Error(`Failed to load meal plans: ${error.message}`);

	return data.map(plan => ({
		id: plan.id,
		weekStart: plan.week_start,
		note: plan.note,
		mealCount: plan.meals[0]?.count ?? 0
	}));
}

async function getMealPlanByUserId(
	userId: string,
	planId: string
): Promise<MealPlanDTO | null> {
	'use cache';
	cacheTag(mealPlanTag(planId));
	cacheLife('hours');

	const supabase = createAdminClient();
	const { data, error } = await supabase
		.from('meal_plans')
		.select(`id, week_start, servings, meals(${MEAL_COLUMNS})`)
		.eq('id', planId)
		.eq('user_id', userId)
		.maybeSingle();
	if (error) throw new Error(`Failed to load meal plan: ${error.message}`);
	if (!data) return null;

	return {
		id: data.id,
		weekStart: data.week_start,
		meals: data.meals.map(meal => toMeal(meal, data.servings))
	};
}

/** Meal plans of the signed-in user, newest first. */
export async function getMyMealPlans(
	returnTo = '/plans'
): Promise<MealPlanSummaryDTO[]> {
	const user = await requireUser(returnTo);
	return await getMealPlansByUserId(user.id);
}

/**
 * A meal plan with its meals, or null if it does not exist or is not the
 * signed-in user's.
 *
 * cache(): generateMetadata and the page share one call per request.
 */
export const getMyMealPlan = cache(
	async (planId: string): Promise<MealPlanDTO | null> => {
		const user = await requireUser(`/plans/${planId}`);
		if (!isId(planId)) return null;

		return await getMealPlanByUserId(user.id, planId);
	}
);

/**
 * Deletes a meal plan of a user. Its meals, ingredients and steps go with it
 * (on delete cascade).
 *
 * Returns false if the plan does not exist or is not the user's.
 */
export async function deleteMyMealPlan(
	userId: string,
	planId: string
): Promise<boolean> {
	if (!isId(planId)) return false;

	const supabase = await createClient();
	const { data, error } = await supabase
		.from('meal_plans')
		.delete()
		.eq('id', planId)
		.eq('user_id', userId)
		.select('id');
	if (error) throw new Error(`Failed to delete meal plan: ${error.message}`);

	return data.length > 0;
}

export async function createMealPlan(
	userId: string,
	planData: {
		weekStart: string;
		note: string | null;
		preferences: PreferencesInput;
		plan: GeneratedPlan;
	}
) {
	const supabase = await createClient();
	const { weekStart, note, preferences, plan } = planData;

	const { data: planRow, error: planError } = await supabase
		.from('meal_plans')
		.insert({
			user_id: userId,
			week_start: weekStart,
			note,
			meal_types: preferences.mealTypes,
			categories: preferences.categories,
			appliances: preferences.appliances,
			servings: preferences.servings,
			diet: preferences.diet,
			allergens: preferences.allergens,
			disliked_ingredients: preferences.dislikedIngredients,
			max_prep_minutes: preferences.maxPrepMinutes,
			daily_kcal_target: preferences.dailyKcalTarget,
			cooking_skill: preferences.cookingSkill,
			weekly_budget_czk: preferences.weeklyBudgetCzk
		})
		.select('id')
		.single();

	if (planError?.code === '23505') throw new PlanExistsError();
	if (planError)
		throw new Error(`Failed to create meal plan: ${planError.message}`);

	const planId = planRow.id;

	try {
		const { data: mealRows, error: mealsError } = await supabase
			.from('meals')
			.insert(
				plan.meals.map(meal => ({
					plan_id: planId,
					date: meal.date,
					meal_type: meal.mealType,
					name: meal.name,
					category: meal.category,
					prep_minutes: meal.prepMinutes,
					kcal: meal.kcal,
					protein_g: meal.protein,
					carbs_g: meal.carbs,
					fat_g: meal.fat
				}))
			)
			.select('id, date, meal_type');

		if (mealsError)
			throw new Error(`Failed to save meals: ${mealsError.message}`);

		function findMealId(date: string, mealType: string): string {
			const meal = mealRows!.find(
				m => m.date === date && m.meal_type === mealType
			);
			if (!meal)
				throw new Error(`Meal not found for date ${date} and type ${mealType}`);
			return meal.id;
		}

		const steps = plan.meals.flatMap(meal =>
			meal.steps.map((text, index) => ({
				meal_id: findMealId(meal.date, meal.mealType),
				position: index + 1,
				text
			}))
		);

		const ingredients = plan.meals.flatMap(meal =>
			meal.ingredients.map(ingredient => ({
				meal_id: findMealId(meal.date, meal.mealType),
				name: normalizeIngredientName(ingredient.name),
				quantity: ingredient.quantity,
				unit: ingredient.unit
			}))
		);

		const { error: ingredientsError } = await supabase
			.from('meal_ingredients')
			.insert(ingredients);

		if (ingredientsError)
			throw new Error(
				`Failed to save ingredients: ${ingredientsError.message}`
			);

		const { error: stepsError } = await supabase
			.from('meal_steps')
			.insert(steps);
		if (stepsError)
			throw new Error(`Failed to save steps: ${stepsError.message}`);
		// The shopping list is computed from meal_ingredients when it is shown.
	} catch (error) {
		await supabase.from('meal_plans').delete().eq('id', planId);
		throw error;
	}

	return planId;
}
