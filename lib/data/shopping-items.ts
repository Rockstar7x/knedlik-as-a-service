import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';

import { requireUser } from '@/lib/auth/dal';
import { mealPlanTag, shoppingListTag } from '@/lib/data/tags';
import { type ShoppingItem } from '@/lib/meals';
import {
	type ShoppingIngredient,
	shoppingItemKey,
	type ShoppingMeal
} from '@/lib/shopping-list';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { isId } from '@/lib/validation/ids';
import { type ShoppingListScope } from '@/lib/validation/shopping-list';
import { addDays } from '@/lib/week';

// Shopping lists are computed from meal_ingredients: this returns the meals
// with their ingredients and groupShoppingList() in lib/shopping-list.ts
// merges and sorts them.

export type ShoppingListDTO = {
	weekStart: string;
	/** The meal the list is for, if it is the list of one meal. */
	meal: { id: string; name: string } | null;
	/** The meals the list is for, with their ingredients. */
	meals: ShoppingMeal[];
};

async function getPlanIngredientsByUserId(
	userId: string,
	planId: string
): Promise<{ weekStart: string; meals: ShoppingMeal[] } | null> {
	'use cache';
	cacheTag(mealPlanTag(planId), shoppingListTag(planId));
	cacheLife('hours');

	const supabase = createAdminClient();
	const { data, error } = await supabase
		.from('meal_plans')
		.select(
			'week_start, meals(id, date, meal_type, name, meal_ingredients(id, name, quantity, unit, checked))'
		)
		.eq('id', planId)
		.eq('user_id', userId)
		.maybeSingle();
	if (error) throw new Error(`Failed to load shopping list: ${error.message}`);
	if (!data) return null;

	return {
		weekStart: data.week_start,
		meals: data.meals.map(meal => ({
			id: meal.id,
			date: meal.date,
			mealType: meal.meal_type,
			name: meal.name,
			ingredients: meal.meal_ingredients
		}))
	};
}

/**
 * Shopping list of a plan, one day of it or one meal of it. Null if the plan
 * does not exist or is not the signed-in user's, or if the day is not in the
 * plan's week or the meal is not in the plan.
 */
export async function getMyShoppingList(
	planId: string,
	scope: ShoppingListScope
): Promise<ShoppingListDTO | null> {
	const user = await requireUser(`/plans/${planId}/shopping-list`);
	if (!isId(planId)) return null;

	const plan = await getPlanIngredientsByUserId(user.id, planId);
	if (!plan) return null;

	let meals = plan.meals;
	let meal: ShoppingListDTO['meal'] = null;

	if (scope.kind === 'day') {
		const weekDays = [0, 1, 2, 3, 4, 5, 6].map(offset =>
			addDays(plan.weekStart, offset)
		);
		if (!weekDays.includes(scope.date)) return null;
		meals = meals.filter(m => m.date === scope.date);
	} else if (scope.kind === 'meal') {
		meals = meals.filter(m => m.id === scope.mealId);
		if (meals.length === 0) return null;
		meal = { id: meals[0].id, name: meals[0].name };
	}

	return { weekStart: plan.weekStart, meal, meals };
}

/**
 * Checks or unchecks ingredients of a user's plan (all the ingredients merged
 * into one shopping item). False if the plan is not the user's or none of the
 * ingredients is in it.
 */
export async function setMyIngredientsChecked(
	userId: string,
	planId: string,
	ingredientIds: string[],
	checked: boolean
): Promise<boolean> {
	if (!isId(planId) || !ingredientIds.every(isId)) return false;

	const mealIds = await getMyPlanMealIds(planId, userId);
	if (!mealIds) return false;

	const supabase = await createClient();
	const { data, error } = await supabase
		.from('meal_ingredients')
		.update({ checked })
		.in('id', ingredientIds)
		.in('meal_id', mealIds)
		.select('id');
	if (error) throw new Error(`Failed to update ingredients: ${error.message}`);
	return data.length > 0;
}

const QUANTITY_TOLERANCE = 0.001;

/**
 * Call after the ingredients of a meal were replaced. New and changed shopping
 * items become unchecked, unchanged ones keep their check:
 *
 *   - an item whose total over the plan changed (new, removed or different
 *     quantity) is unchecked everywhere in the plan
 *   - the new ingredients of an unchanged item are checked if all the old
 *     ones were
 *
 * @param before ingredients of the meal before it was replaced
 */
export async function updateChecksAfterReplace(
	userId: string,
	planId: string,
	mealId: string,
	before: Omit<ShoppingIngredient, 'id'>[]
): Promise<void> {
	if (!isId(planId)) throw new Error('Meal plan not found.');

	const supabase = await createClient();
	const { data, error } = await supabase
		.from('meal_plans')
		.select('meals(id, meal_ingredients(id, name, quantity, unit))')
		.eq('id', planId)
		.eq('user_id', userId)
		.maybeSingle();
	if (error) throw new Error(`Failed to load ingredients: ${error.message}`);
	if (!data) throw new Error('Meal plan not found.');

	const rows = data.meals.flatMap(meal =>
		meal.meal_ingredients.map(row => ({ ...row, mealId: meal.id }))
	);
	const after = rows.filter(row => row.mealId === mealId);

	// The rest of the plan did not change, so the plan total of an item changed
	// exactly when the meal's total of it changed.
	const beforeTotals = totalsByKey(before);
	const afterTotals = totalsByKey(after);
	const changedKeys = new Set(
		[...beforeTotals.keys(), ...afterTotals.keys()].filter(
			key =>
				Math.abs(
					(beforeTotals.get(key)?.quantity ?? 0) -
						(afterTotals.get(key)?.quantity ?? 0)
				) >= QUANTITY_TOLERANCE
		)
	);

	const toCheck = after
		.filter(row => {
			const key = shoppingItemKey(row);
			return !changedKeys.has(key) && beforeTotals.get(key)?.allChecked;
		})
		.map(row => row.id);
	const toUncheck = rows
		.filter(row => changedKeys.has(shoppingItemKey(row)))
		.map(row => row.id);

	const results = await Promise.all(
		[
			{ ids: toCheck, checked: true },
			{ ids: toUncheck, checked: false }
		]
			.filter(({ ids }) => ids.length > 0)
			.map(({ ids, checked }) =>
				supabase.from('meal_ingredients').update({ checked }).in('id', ids)
			)
	);
	const failed = results.find(result => result.error);
	if (failed?.error) {
		throw new Error(
			`Failed to update shopping checks: ${failed.error.message}`
		);
	}
}

function totalsByKey(
	ingredients: {
		name: string;
		quantity: number;
		unit: ShoppingItem['unit'];
		checked?: boolean;
	}[]
) {
	return new Map(
		[...Map.groupBy(ingredients, shoppingItemKey)].map(([key, group]) => [
			key,
			{
				quantity: group.reduce(
					(sum, ingredient) => sum + ingredient.quantity,
					0
				),
				allChecked: group.every(ingredient => ingredient.checked === true)
			}
		])
	);
}

/** Ids of the meals of the user's plan, or null if it is not the user's. */
async function getMyPlanMealIds(
	planId: string,
	userId: string
): Promise<string[] | null> {
	const supabase = await createClient();
	const { data, error } = await supabase
		.from('meal_plans')
		.select('meals(id)')
		.eq('id', planId)
		.eq('user_id', userId)
		.maybeSingle();
	if (error) throw new Error(`Failed to load meal plan: ${error.message}`);
	return data ? data.meals.map(meal => meal.id) : null;
}
