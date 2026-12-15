import 'server-only';
import { redirect } from 'next/navigation';
import { cache } from 'react';

import { createClient } from '@/lib/supabase/server';

export type SessionUser = { id: string; email: string | null };

// getClaims() checks the token locally; for password changes use getUser().
// cache(): one check per render, however many components ask.
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
	const supabase = await createClient();
	const { data, error } = await supabase.auth.getClaims();
	if (error || !data) return null;

	const { sub, email } = data.claims;
	return { id: sub, email: typeof email === 'string' ? email : null };
});

// Actions return this instead of calling requireUser(): a redirect would
// reject the action's promise on the client.
export const SIGNED_OUT_ERROR = 'You are not logged in. Please log in again.';

// For pages: visitors go to login and come back to `returnTo` afterwards.
export async function requireUser(returnTo = '/'): Promise<SessionUser> {
	const user = await getCurrentUser();
	if (!user) {
		redirect(`/auth/login?next=${encodeURIComponent(returnTo)}`);
	}
	return user;
}
