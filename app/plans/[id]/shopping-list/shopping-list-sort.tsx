import Link from 'next/link';

import { type ShoppingListSort } from '@/lib/shopping-list';
import { cn } from '@/lib/utils';
import {
	type ShoppingListScope,
	shoppingListHref,
	shoppingListSorts
} from '@/lib/validation/shopping-list';

const SORT_LABELS: Record<ShoppingListSort, string> = {
	name: 'A–Z',
	day: 'By day',
	meal: 'By meal'
};

type ShoppingListSortProps = {
	planId: string;
	scope: ShoppingListScope;
	current: ShoppingListSort;
};

/**
 * Links rather than client state: the order is in the URL, so it survives a
 * reload and the page renders it on the server.
 */
export function ShoppingListSortLinks({
	planId,
	scope,
	current
}: ShoppingListSortProps) {
	const sorts = shoppingListSorts(scope);
	if (sorts.length < 2) return null;

	return (
		<nav aria-label="Sort the shopping list">
			<ul className="inline-flex gap-1 rounded-4xl bg-muted p-1">
				{sorts.map(sort => {
					const isActive = sort === current;
					return (
						<li key={sort}>
							<Link
								href={shoppingListHref(planId, scope, sort)}
								aria-current={isActive ? 'page' : undefined}
								// The list changes in place, so keep the scroll position.
								scroll={false}
								className={cn(
									'inline-flex h-7 items-center rounded-4xl px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-hidden',
									isActive && 'bg-background text-foreground shadow-sm'
								)}
							>
								{SORT_LABELS[sort]}
							</Link>
						</li>
					);
				})}
			</ul>
		</nav>
	);
}
