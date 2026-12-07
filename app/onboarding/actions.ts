'use server';

import { refresh } from 'next/cache';
import { redirect, unstable_rethrow } from 'next/navigation';
import { z } from 'zod';

import { saveMyPreferences } from '@/lib/data/preferences';
import {
	preferencesFromFormData,
	preferencesSchema
} from '@/lib/validation/preferences';

/** Form values as the inputs hold them: checkbox groups as arrays, the rest as text. */
export type PreferencesFormValues = {
	mealTypes: string[];
	categories: string[];
	appliances: string[];
	servings: string;
	diet: string;
	allergens: string[];
	dislikedIngredients: string;
	maxPrepMinutes: string;
	dailyKcalTarget: string;
	cookingSkill: string;
	weeklyBudgetCzk: string;
};

export type PreferencesFormState = {
	formError?: string;
	fieldErrors?: Partial<Record<string, string[]>>;
	values?: PreferencesFormValues;
	saved?: boolean;
};

/**
 * Where the form is used. Onboarding (and editing from /onboarding) continues
 * to the plans; the profile page stays and confirms the save.
 */
export type PreferencesFormMode = 'onboarding' | 'edit' | 'profile';

function asStrings(entries: FormDataEntryValue[]) {
	return entries.filter((entry): entry is string => typeof entry === 'string');
}

function asString(entry: FormDataEntryValue | null) {
	return typeof entry === 'string' ? entry : '';
}

/** Bound to a mode in the form: savePreferences.bind(null, mode). */
export async function savePreferences(
	mode: PreferencesFormMode,
	_prev: PreferencesFormState,
	formData: FormData
): Promise<PreferencesFormState> {
	const raw = preferencesFromFormData(formData);
	const values: PreferencesFormValues = {
		mealTypes: asStrings(raw.mealTypes),
		categories: asStrings(raw.categories),
		appliances: asStrings(raw.appliances),
		servings: asString(raw.servings),
		diet: asString(raw.diet),
		allergens: asStrings(raw.allergens),
		dislikedIngredients: asString(raw.dislikedIngredients),
		maxPrepMinutes: asString(raw.maxPrepMinutes),
		dailyKcalTarget: asString(raw.dailyKcalTarget),
		cookingSkill: asString(raw.cookingSkill),
		weeklyBudgetCzk: asString(raw.weeklyBudgetCzk)
	};

	const parsed = preferencesSchema.safeParse(raw);
	if (!parsed.success) {
		return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
	}

	try {
		// Checks the signed-in user itself (requireUser), and RLS limits the
		// write to the user's own row.
		await saveMyPreferences(parsed.data);
	} catch (error) {
		// Let Next.js handle its own control flow, e.g. requireUser()'s redirect
		// to login when the session expired while the form was open.
		unstable_rethrow(error);
		return {
			formError: 'Could not save your preferences. Please try again.',
			values
		};
	}

	if (mode === 'profile') {
		// Re-render the page with the saved values as the new defaults.
		refresh();
		return { saved: true };
	}

	// Outside try/catch: redirect() works by throwing.
	redirect('/plans');
}
