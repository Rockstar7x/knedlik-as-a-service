import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
	/* config options here */
	experimental: {
		agentFeedback: true
	},
	cacheComponents: true,
	reactCompiler: true,
	partialPrefetching: true,
	rewrites: async () => [
		{ source: '/auth/confirm', destination: '/api/auth/confirm' }
	]
};

export default nextConfig;
