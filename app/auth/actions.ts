'use server';

import { redirect } from 'next/navigation';

import { publicEnv } from '@/lib/env';
import { createClient } from '@/lib/supabase/server';
import {
	type LoginInput,
	loginInputSchema,
	type SignUpValues,
	signUpSchema
} from '@/lib/validation/auth';

export type AuthResult = { formError?: string };

const INVALID_INPUT = 'Check the form and try again.';

export async function signUp(input: SignUpValues): Promise<AuthResult> {
	const parsed = signUpSchema.safeParse(input);
	if (!parsed.success) {
		return { formError: INVALID_INPUT };
	}
	const { name, email, password } = parsed.data;

	const supabase = await createClient();
	const { data, error } = await supabase.auth.signUp({
		email,
		password,
		options: {
			// Read by the handle_new_user() trigger to fill profiles.name.
			data: { name },
			// Configured URL rather than the request's Origin header, so the link
			// always points at our own site. Must be allowed in Supabase Auth's
			// redirect URL list.
			emailRedirectTo: `${publicEnv().NEXT_PUBLIC_SITE_URL}/auth/confirm?next=/onboarding`
		}
	});

	if (error) {
		return { formError: error.message };
	}

	// If "Confirm email" is disabled in Supabase, the user is signed in already.
	if (data.session) {
		redirect('/onboarding');
	}
	redirect('/auth/sign-up-success');
}

export async function signIn(input: LoginInput): Promise<AuthResult> {
	const parsed = loginInputSchema.safeParse(input);
	if (!parsed.success) {
		return { formError: INVALID_INPUT };
	}
	const { email, password, next } = parsed.data;

	const supabase = await createClient();
	const { error } = await supabase.auth.signInWithPassword({ email, password });

	if (error) {
		return { formError: error.message };
	}
	// `next` is validated by safeRedirectPath, so this cannot leave the site.
	redirect(next);
}

export async function signOut() {
	const supabase = await createClient();
	await supabase.auth.signOut();
	redirect('/');
}
