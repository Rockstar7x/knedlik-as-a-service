'use server';

import { refresh } from 'next/cache';
import { redirect, unstable_rethrow } from 'next/navigation';
import { z } from 'zod';

import { requireUser } from '@/lib/auth/dal';
import { updateMyName } from '@/lib/data/profiles';
import { createClient } from '@/lib/supabase/server';
import { changePasswordSchema, updateNameSchema } from '@/lib/validation/auth';

export type ProfileFormState = {
	formError?: string;
	fieldErrors?: Partial<Record<string, string[]>>;
	name?: string;
	saved?: boolean;
};

export async function updateName(
	_prev: ProfileFormState,
	formData: FormData
): Promise<ProfileFormState> {
	const rawName = formData.get('name');
	const name = typeof rawName === 'string' ? rawName : '';

	const parsed = updateNameSchema.safeParse({ name });
	if (!parsed.success) {
		return { fieldErrors: z.flattenError(parsed.error).fieldErrors, name };
	}

	try {
		if (!(await updateMyName(parsed.data.name))) {
			return { formError: 'Your profile was not found.', name };
		}
	} catch (error) {
		unstable_rethrow(error);
		console.error(error);
		return { formError: 'Could not save your name. Please try again.', name };
	}

	// The header shows the name too.
	refresh();
	return { saved: true };
}

export async function changePassword(
	_prev: ProfileFormState,
	formData: FormData
): Promise<ProfileFormState> {
	await requireUser('/profile/password');

	const parsed = changePasswordSchema.safeParse(Object.fromEntries(formData));
	if (!parsed.success) {
		return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
	}
	const { currentPassword, password } = parsed.data;

	const supabase = await createClient();
	const { data: userData, error: userError } = await supabase.auth.getUser();
	if (userError || !userData.user.email) {
		redirect('/auth/login?next=/profile/password');
	}

	const { error: signInError } = await supabase.auth.signInWithPassword({
		email: userData.user.email,
		password: currentPassword
	});
	if (signInError) {
		return {
			fieldErrors: { currentPassword: ['The current password is wrong.'] }
		};
	}

	const { error } = await supabase.auth.updateUser({ password });
	if (error) {
		return { formError: error.message };
	}

	return { saved: true };
}
