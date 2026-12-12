import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
	return {
		rules: {
			userAgent: '*',
			allow: '/',
			// Pages behind sign-in, and the internal component showcase.
			disallow: ['/plans', '/profile', '/onboarding', '/design']
		},
		sitemap: `${SITE_URL}/sitemap.xml`
	};
}
