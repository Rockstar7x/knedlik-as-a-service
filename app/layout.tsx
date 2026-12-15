import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { Toaster } from 'sonner';

import { UserProvider } from '@/components/auth/user-provider';
import { Providers } from '@/components/providers';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { getMyProfile } from '@/lib/data/profiles';
import { SITE_URL } from '@/lib/site';

import './globals.css';

const geistSans = Geist({
	variable: '--font-geist-sans',
	subsets: ['latin']
});

const geistMono = Geist_Mono({
	variable: '--font-geist-mono',
	subsets: ['latin']
});

const title = 'Knedlík as a Service';
const description =
	'Knedlík as a Service (KaaS) is a web app that uses AI to generate a personalized weekly meal plan with recipes, approximate nutritional values and an automatically merged shopping list.';

export const metadata: Metadata = {
	title: {
		default: title,
		template: '%s | KaaS'
	},
	description,
	metadataBase: new URL(SITE_URL),
	openGraph: {
		title,
		description,
		siteName: 'KaaS'
	}
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
	const userPromise = getMyProfile();

	return (
		<html
			lang="en"
			className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
		>
			<body className="flex min-h-full flex-col">
				<a
					href="#main"
					className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-background focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:ring-3 focus:ring-ring/50"
				>
					Skip to content
				</a>
				<Providers>
					<UserProvider userPromise={userPromise}>
						<SiteHeader />
						{children}
						<SiteFooter />
						<Toaster richColors />
					</UserProvider>
				</Providers>
			</body>
		</html>
	);
}
