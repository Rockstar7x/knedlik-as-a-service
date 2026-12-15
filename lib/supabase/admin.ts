import 'server-only';
import { createClient } from '@supabase/supabase-js';

import { publicEnv } from '@/lib/env';

import type { Database } from './database.types';

export function createAdminClient() {
	const secretKey = process.env.SUPABASE_SECRET_KEY;
	if (!secretKey) {
		throw new Error(
			'SUPABASE_SECRET_KEY is not set. Cached reads need it, see .env.example.'
		);
	}

	return createClient<Database>(
		publicEnv().NEXT_PUBLIC_SUPABASE_URL,
		secretKey,
		{ auth: { autoRefreshToken: false, persistSession: false } }
	);
}
