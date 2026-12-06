'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { useUser } from '@/components/auth/user-provider';
import { cn } from '@/lib/utils';

// Profile and password are in the account menu (components/auth/user-menu.tsx).
const LINKS = [{ href: '/plans', label: 'Meal plans' }];

/** Main navigation for signed-in users; visitors see nothing. */
export function SiteNav() {
	const user = useUser();
	const pathname = usePathname();

	if (!user) return null;

	return (
		<nav aria-label="Main">
			<ul className="flex gap-1">
				{LINKS.map(({ href, label }) => {
					// /plans stays active on a plan's detail, recipe and shopping list.
					const isActive = pathname === href || pathname.startsWith(`${href}/`);
					return (
						<li key={href}>
							<Link
								href={href}
								aria-current={isActive ? 'page' : undefined}
								className={cn(
									'inline-flex h-8 items-center rounded-4xl px-3 text-sm font-medium text-primary-foreground/75 transition-colors hover:bg-primary-foreground/15 hover:text-primary-foreground focus-visible:ring-3 focus-visible:ring-primary-foreground/50 focus-visible:outline-none',
									isActive && 'bg-primary-foreground/20 text-primary-foreground'
								)}
							>
								{label}
							</Link>
						</li>
					);
				})}
			</ul>
		</nav>
	);
}
