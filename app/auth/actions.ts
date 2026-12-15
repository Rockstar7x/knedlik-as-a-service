'use server';

import { refresh } from 'next/cache';

import { type ActionResult } from '@/lib/action-result';
import { publicEnv } from '@/lib/env';
import { createClient } from '@/lib/supabase/server';
import {
	type LoginInput,
	loginInputSchema,
	type SignUpValues,
	signUpSchema
} from '@/lib/validation/auth';

const INVALID_INPUT = 'Check the form and try again.';

type RedirectResult = ActionResult<{ redirectTo: string }>;

export async function signUpAction(
	input: SignUpValues
): Promise<RedirectResult> {
	const parsed = signUpSchema.safeParse(input);
	if (!parsed.success) {
		return { error: INVALID_INPUT };
	}
	const { name, email, password } = parsed.data;

	const supabase = await createClient();
	const { data, error } = await supabase.auth.signUp({
		email,
		password,
		options: {
			data: { name },
			// Must be allowed in Supabase Auth's redirect URL list.
			emailRedirectTo: `${publicEnv().NEXT_PUBLIC_SITE_URL}/auth/confirm?next=/onboarding`
		}
	});

	if (error) {
		return { error: error.message };
	}

	if (data.session) {
		refresh();
		return { redirectTo: '/onboarding' };
	}
	return { redirectTo: '/auth/sign-up-success' };
}

export async function signInAction(input: LoginInput): Promise<RedirectResult> {
	const parsed = loginInputSchema.safeParse(input);
	if (!parsed.success) {
		return { error: INVALID_INPUT };
	}
	const { email, password, next } = parsed.data;

	const supabase = await createClient();
	const { error } = await supabase.auth.signInWithPassword({ email, password });

	if (error) {
		return { error: error.message };
	}

	refresh();
	return { redirectTo: next };
}

export async function signOutAction(): Promise<ActionResult> {
	const supabase = await createClient();
	const { error } = await supabase.auth.signOut();
	if (error) {
		return { error: 'Could not log out. Please try again.' };
	}

	refresh();
	return {};
}
