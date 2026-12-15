import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { cache } from 'react';

import { getCurrentUser } from '@/lib/auth/dal';
import { profileTag } from '@/lib/data/tags';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

/** What the UI may know about the signed-in user. Keep it narrow. */
export type ProfileDTO = { name: string | null; email: string };

async function getProfileByUserId(userId: string): Promise<ProfileDTO | null> {
	'use cache';
	cacheTag(profileTag(userId));
	cacheLife('hours');

	const supabase = createAdminClient();
	const { data, error } = await supabase
		.from('profiles')
		.select('name, email')
		.eq('id', userId)
		.maybeSingle();
	if (error) throw new Error(`Failed to load profile: ${error.message}`);
	return data;
}

/**
 * Profile of the signed-in user, or null for visitors.
 * cache(): the header and the page share one call per request.
 */
export const getMyProfile = cache(async (): Promise<ProfileDTO | null> => {
	const user = await getCurrentUser();
	if (!user) return null;

	const profile = await getProfileByUserId(user.id);
	// A missing row means the signup trigger failed; still show who is signed in.
	return profile ?? { name: null, email: user.email ?? '' };
});

/**
 * Renames a user. False if they have no profile row.
 * For Server Actions: `userId` is the id of the signed-in user, and RLS
 * limits the write to their own row.
 */
export async function updateMyName(
	userId: string,
	name: string
): Promise<boolean> {
	const supabase = await createClient();
	const { data, error } = await supabase
		.from('profiles')
		.update({ name })
		.eq('id', userId)
		.select('id');
	if (error) throw new Error(`Failed to update profile: ${error.message}`);
	return data.length > 0;
}
