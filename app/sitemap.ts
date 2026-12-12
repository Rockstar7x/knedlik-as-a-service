import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/lib/site';

// Only the pages a signed-out visitor can open.
export default function sitemap(): MetadataRoute.Sitemap {
	return [
		{ url: SITE_URL, changeFrequency: 'monthly', priority: 1 },
		{
			url: `${SITE_URL}/auth/sign-up`,
			changeFrequency: 'yearly',
			priority: 0.8
		},
		{
			url: `${SITE_URL}/auth/login`,
			changeFrequency: 'yearly',
			priority: 0.5
		}
	];
}
