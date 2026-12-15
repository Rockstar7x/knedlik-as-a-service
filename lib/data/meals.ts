import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { cache } from 'react';

import {
	type GeneratedMeal,
	type MealSlot,
	normalizeIngredientName,
	type PlanPreferences
} from '@/lib/ai';
import { requireUser } from '@/lib/auth/dal';
import { updateChecksAfterReplace } from '@/lib/data/shopping-items';
import { mealPlanTag } from '@/lib/data/tags';
import { type Meal, type Recipe } from '@/lib/meals';
import { createAdminClient } from '@/lib/supabase/admin';
import type { Tables } from '@/lib/supabase/database.types';
import { createClient } from '@/lib/supabase/server';
import { isId } from '@/lib/validation/ids';

/** Columns of public.meals that make up a Meal. Shared by every meal query. */
export const MEAL_COLUMNS =
	'id, date, meal_type, name, category, prep_minutes, kcal, protein_g, carbs_g, fat_g' as const;

type MealRow = Pick<
	Tables<'meals'>,
	| 'id'
	| 'date'
	| 'meal_type'
	| 'name'
	| 'category'
	| 'prep_minutes'
	| 'kcal'
	| 'protein_g'
	| 'carbs_g'
	| 'fat_g'
>;

/** A meal has no servings of its own; it is cooked for the plan's servings. */
export function toMeal(row: MealRow, servings: number): Meal {
	return {
		id: row.id,
		date: row.date,
		mealType: row.meal_type,
		name: row.name,
		category: row.category,
		preparationTime: row.prep_minutes,
		servings,
		kcal: row.kcal,
		protein: row.protein_g,
		carbs: row.carbs_g,
		fat: row.fat_g
	};
}

async function getMealByUserId(
	userId: string,
	planId: string,
	mealId: string
): Promise<Recipe | null> {
	'use cache';
	cacheTag(mealPlanTag(planId));
	cacheLife('hours');

	const supabase = createAdminClient();
	const { data, error } = await supabase
		.from('meals')
		.select(
			`${MEAL_COLUMNS}, meal_plans!inner(servings), meal_ingredients(id, name, quantity, unit), meal_steps(position, text)`
		)
		.eq('id', mealId)
		.eq('plan_id', planId)
		.eq('meal_plans.user_id', userId)
		.order('name', { referencedTable: 'meal_ingredients' })
		.order('position', { referencedTable: 'meal_steps' })
		.maybeSingle();
	if (error) throw new Error(`Failed to load meal: ${error.message}`);
	if (!data) return null;

	return {
		...toMeal(data, data.meal_plans.servings),
		ingredients: data.meal_ingredients,
		steps: data.meal_steps
	};
}

/**
 * A meal with its ingredients and steps, or null if it does not exist, does
 * not belong to the plan, or the plan is not the signed-in user's.
 *
 * cache(): generateMetadata and the page share one call per request.
 */
export const getMyMeal = cache(
	async (planId: string, mealId: string): Promise<Recipe | null> => {
		const user = await requireUser(`/plans/${planId}/meals/${mealId}`);
		if (!isId(planId) || !isId(mealId)) return null;

		return await getMealByUserId(user.id, planId, mealId);
	}
);

export type MealReplacementContext = {
	weekStart: string;
	preferences: PlanPreferences;
	slot: MealSlot;
	currentMealName: string;
	otherMealNames: string[];
};

export async function getMealReplacementContext(
	userId: string,
	planId: string,
	mealId: string
): Promise<MealReplacementContext | null> {
	if (!isId(planId) || !isId(mealId)) return null;

	const supabase = await createClient();
	const { data, error } = await supabase
		.from('meal_plans')
		.select(
			'week_start, meal_types, categories, appliances, servings, diet, allergens, disliked_ingredients, max_prep_minutes, daily_kcal_target, cooking_skill, weekly_budget_czk, meals(id, date, meal_type, name)'
		)
		.eq('id', planId)
		.eq('user_id', userId)
		.maybeSingle();
	if (error) throw new Error(`Failed to load meal plan: ${error.message}`);
	if (!data) return null;

	const meal = data.meals.find(m => m.id === mealId);
	if (!meal) return null;

	return {
		weekStart: data.week_start,
		preferences: {
			mealTypes: data.meal_types,
			categories: data.categories,
			appliances: data.appliances,
			servings: data.servings,
			diet: data.diet,
			allergens: data.allergens,
			dislikedIngredients: data.disliked_ingredients,
			maxPrepMinutes: data.max_prep_minutes,
			dailyKcalTarget: data.daily_kcal_target,
			cookingSkill: data.cooking_skill,
			weeklyBudgetCzk: data.weekly_budget_czk
		},
		slot: { date: meal.date, mealType: meal.meal_type },
		currentMealName: meal.name,
		otherMealNames: data.meals.filter(m => m.id !== mealId).map(m => m.name)
	};
}

export async function replaceMeal(
	userId: string,
	planId: string,
	mealId: string,
	meal: GeneratedMeal
): Promise<void> {
	if (!isId(planId) || !isId(mealId)) throw new Error('Meal not found.');

	const supabase = await createClient();
	const { data: owned, error: ownedError } = await supabase
		.from('meals')
		.select(
			'id, meal_plans!inner(user_id), meal_ingredients(name, quantity, unit, checked)'
		)
		.eq('id', mealId)
		.eq('plan_id', planId)
		.eq('meal_plans.user_id', userId)
		.maybeSingle();
	if (ownedError) {
		throw new Error(`Failed to load meal: ${ownedError.message}`);
	}
	if (!owned) throw new Error('Meal not found.');

	const { error: mealError } = await supabase
		.from('meals')
		.update({
			name: meal.name,
			category: meal.category,
			prep_minutes: meal.prepMinutes,
			kcal: meal.kcal,
			protein_g: meal.protein,
			carbs_g: meal.carbs,
			fat_g: meal.fat
		})
		.eq('id', mealId)
		.eq('plan_id', planId);
	if (mealError) throw new Error(`Failed to update meal: ${mealError.message}`);

	const { error: deleteStepsError } = await supabase
		.from('meal_steps')
		.delete()
		.eq('meal_id', mealId);
	if (deleteStepsError) {
		throw new Error(`Failed to remove steps: ${deleteStepsError.message}`);
	}

	const { error: deleteIngredientsError } = await supabase
		.from('meal_ingredients')
		.delete()
		.eq('meal_id', mealId);
	if (deleteIngredientsError) {
		throw new Error(
			`Failed to remove ingredients: ${deleteIngredientsError.message}`
		);
	}

	const { error: stepsError } = await supabase.from('meal_steps').insert(
		meal.steps.map((text, index) => ({
			meal_id: mealId,
			position: index + 1,
			text
		}))
	);
	if (stepsError)
		throw new Error(`Failed to save steps: ${stepsError.message}`);

	const { error: ingredientsError } = await supabase
		.from('meal_ingredients')
		.insert(
			meal.ingredients.map(ingredient => ({
				meal_id: mealId,
				name: normalizeIngredientName(ingredient.name),
				quantity: ingredient.quantity,
				unit: ingredient.unit
			}))
		);
	if (ingredientsError) {
		throw new Error(`Failed to save ingredients: ${ingredientsError.message}`);
	}

	// The ingredients before the replacement decide which shopping items stay
	// checked: new and changed items become unchecked.
	await updateChecksAfterReplace(
		userId,
		planId,
		mealId,
		owned.meal_ingredients
	);
}
