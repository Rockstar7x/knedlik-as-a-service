import Link from 'next/link';
import { Suspense } from 'react';

import { UserMenu, UserMenuSkeleton } from '@/components/auth/user-menu';
import { SiteNav } from '@/components/site-nav';

export function SiteHeader() {
	return (
		<header className="mb-6 bg-primary text-primary-foreground">
			<div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-x-6 gap-y-3 p-2">
				<div className="flex flex-wrap items-center gap-x-6 gap-y-3">
					<Link href="/" className="font-semibold">
						Knedlík as a Service
					</Link>
					{/* SiteNav and UserMenu suspend on the user promise; the logo is static. */}
					<Suspense fallback={null}>
						<SiteNav />
					</Suspense>
				</div>
				<Suspense fallback={<UserMenuSkeleton />}>
					<UserMenu />
				</Suspense>
			</div>
		</header>
	);
}
