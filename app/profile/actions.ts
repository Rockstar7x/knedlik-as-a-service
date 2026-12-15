'use server';

import { refresh } from 'next/cache';

import { type ActionResult } from '@/lib/action-result';
import { getCurrentUser, SIGNED_OUT_ERROR } from '@/lib/auth/dal';
import { updateMyName } from '@/lib/data/profiles';
import { createClient } from '@/lib/supabase/server';
import {
	type ChangePasswordValues,
	changePasswordSchema,
	type UpdateNameValues,
	updateNameSchema
} from '@/lib/validation/auth';

const INVALID_INPUT = 'Check the form and try again.';

export async function updateName(
	input: UpdateNameValues
): Promise<ActionResult> {
	if (!(await getCurrentUser())) {
		return { error: SIGNED_OUT_ERROR };
	}

	const parsed = updateNameSchema.safeParse(input);
	if (!parsed.success) {
		return { error: INVALID_INPUT };
	}

	try {
		if (!(await updateMyName(parsed.data.name))) {
			return { error: 'Your profile was not found.' };
		}
	} catch (error) {
		console.error('Error saving name:', error);
		return { error: 'Could not save your name. Please try again.' };
	}

	refresh();
	return {};
}

export async function changePassword(
	input: ChangePasswordValues
): Promise<ActionResult> {
	const supabase = await createClient();
	const { data: userData, error: userError } = await supabase.auth.getUser();
	if (userError || !userData.user.email) {
		return { error: SIGNED_OUT_ERROR };
	}

	const parsed = changePasswordSchema.safeParse(input);
	if (!parsed.success) {
		return { error: INVALID_INPUT };
	}
	const { currentPassword, password } = parsed.data;

	const { error: signInError } = await supabase.auth.signInWithPassword({
		email: userData.user.email,
		password: currentPassword
	});
	if (signInError) {
		return { error: 'The current password is wrong.' };
	}

	const { error } = await supabase.auth.updateUser({ password });
	if (error) {
		return { error: error.message };
	}

	return {};
}
