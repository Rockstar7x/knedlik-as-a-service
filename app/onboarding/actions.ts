'use server';

import { type ActionResult } from '@/lib/action-result';
import { getCurrentUser, SIGNED_OUT_ERROR } from '@/lib/auth/dal';
import { saveMyPreferences } from '@/lib/data/preferences';
import {
	type PreferencesInput,
	preferencesSchema
} from '@/lib/validation/preferences';

export async function savePreferences(
	input: PreferencesInput
): Promise<ActionResult> {
	if (!(await getCurrentUser())) {
		return { error: SIGNED_OUT_ERROR };
	}

	const parsed = preferencesSchema.safeParse(input);
	if (!parsed.success) {
		return { error: 'Check the form and try again.' };
	}

	try {
		await saveMyPreferences(parsed.data);
	} catch (error) {
		console.error('Error saving preferences:', error);
		return { error: 'Could not save your preferences. Please try again.' };
	}

	return {};
}
