import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { cache } from 'react';

import { requireUser } from '@/lib/auth/dal';
import { preferencesTag } from '@/lib/data/tags';
import { createAdminClient } from '@/lib/supabase/admin';
import type { Tables } from '@/lib/supabase/database.types';
import { createClient } from '@/lib/supabase/server';
import type { PreferencesInput } from '@/lib/validation/preferences';

export type PreferencesDTO = PreferencesInput;

const PREFERENCES_COLUMNS =
	'meal_types, categories, appliances, servings, diet, allergens, disliked_ingredients, max_prep_minutes, daily_kcal_target, cooking_skill, weekly_budget_czk' as const;

type PreferencesRow = Omit<Tables<'preferences'>, 'user_id' | 'updated_at'>;

function toPreferences(row: PreferencesRow): PreferencesDTO {
	return {
		mealTypes: row.meal_types,
		categories: row.categories,
		appliances: row.appliances,
		servings: row.servings,
		diet: row.diet,
		allergens: row.allergens,
		dislikedIngredients: row.disliked_ingredients,
		maxPrepMinutes: row.max_prep_minutes,
		dailyKcalTarget: row.daily_kcal_target,
		cookingSkill: row.cooking_skill,
		weeklyBudgetCzk: row.weekly_budget_czk
	};
}

async function getPreferencesByUserId(
	userId: string
): Promise<PreferencesDTO | null> {
	'use cache';
	cacheTag(preferencesTag(userId));
	cacheLife('hours');

	const supabase = createAdminClient();
	const { data, error } = await supabase
		.from('preferences')
		.select(PREFERENCES_COLUMNS)
		.eq('user_id', userId)
		.maybeSingle();
	if (error) throw new Error(`Failed to load preferences: ${error.message}`);
	return data ? toPreferences(data) : null;
}

/**
 * Preferences of the signed-in user, or null if they have not finished
 * onboarding yet. Redirects visitors to login.
 *
 * cache(): the page and its children share one call per request.
 */
export const getMyPreferences = cache(
	async (returnTo = '/onboarding'): Promise<PreferencesDTO | null> => {
		const user = await requireUser(returnTo);
		return await getPreferencesByUserId(user.id);
	}
);

/**
 * Preferences of a user, read fresh and under RLS.
 * For Server Actions: `userId` is the id of the signed-in user.
 */
export async function getPreferences(
	userId: string
): Promise<PreferencesDTO | null> {
	const supabase = await createClient();
	const { data, error } = await supabase
		.from('preferences')
		.select(PREFERENCES_COLUMNS)
		.eq('user_id', userId)
		.maybeSingle();
	if (error) throw new Error(`Failed to load preferences: ${error.message}`);
	return data ? toPreferences(data) : null;
}

/**
 * Creates or replaces the preferences of a user.
 * For Server Actions: `userId` is the id of the signed-in user, and RLS
 * limits the write to their own row.
 */
export async function saveMyPreferences(
	userId: string,
	input: PreferencesInput
) {
	const supabase = await createClient();
	const { error } = await supabase.from('preferences').upsert({
		user_id: userId,
		meal_types: input.mealTypes,
		categories: input.categories,
		appliances: input.appliances,
		servings: input.servings,
		diet: input.diet,
		allergens: input.allergens,
		disliked_ingredients: input.dislikedIngredients,
		max_prep_minutes: input.maxPrepMinutes,
		daily_kcal_target: input.dailyKcalTarget,
		cooking_skill: input.cookingSkill,
		weekly_budget_czk: input.weeklyBudgetCzk
	});
	if (error) throw new Error(`Failed to save preferences: ${error.message}`);
}
