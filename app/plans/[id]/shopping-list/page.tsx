import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { ShoppingList } from '@/components/shopping-list';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getMyShoppingList } from '@/lib/data/shopping-items';
import { groupShoppingList } from '@/lib/shopping-list';
import {
	parseShoppingListScope,
	parseShoppingListSort,
	shoppingListHref
} from '@/lib/validation/shopping-list';
import { formatDay, formatWeek } from '@/lib/week';

import { ShoppingListSortLinks } from './shopping-list-sort';

export const metadata: Metadata = {
	title: 'Shopping list'
};

// One page for three lists: the whole plan, ?date=YYYY-MM-DD for one day and
// ?meal=<id> for one meal. They share the checked state, see lib/shopping-list.ts.
// ?sort=day|meal splits the list into sections; the default is A–Z.

type ShoppingListPageProps = PageProps<'/plans/[id]/shopping-list'>;

type ShoppingListProps = Pick<ShoppingListPageProps, 'params' | 'searchParams'>;

async function BackLink({ params, searchParams }: ShoppingListProps) {
	const [{ id }, query] = await Promise.all([params, searchParams]);
	const scope = parseShoppingListScope(query);

	const back =
		scope?.kind === 'meal'
			? {
					href: `/plans/${id}/meals/${scope.mealId}`,
					label: '← Back to recipe'
				}
			: { href: `/plans/${id}`, label: '← Back to plan' };

	return (
		<Link
			href={back.href}
			className={buttonVariants({ variant: 'ghost', size: 'sm' })}
		>
			{back.label}
		</Link>
	);
}

async function PlanShoppingList({ params, searchParams }: ShoppingListProps) {
	const [{ id }, query] = await Promise.all([params, searchParams]);
	const scope = parseShoppingListScope(query);
	if (!scope) notFound();
	const sort = parseShoppingListSort(query, scope);

	const list = await getMyShoppingList(id, scope);
	if (!list) notFound();

	const subtitle =
		scope.kind === 'day'
			? formatDay(scope.date)
			: scope.kind === 'meal'
				? list.meal?.name
				: formatWeek(list.weekStart);

	return (
		<>
			<div className="flex flex-wrap items-center justify-between gap-3">
				<p className="text-sm text-muted-foreground">{subtitle}</p>
				{scope.kind !== 'plan' && (
					<Link
						href={shoppingListHref(id, { kind: 'plan' })}
						className={buttonVariants({ variant: 'outline', size: 'sm' })}
					>
						Whole week
					</Link>
				)}
			</div>
			<ShoppingListSortLinks planId={id} scope={scope} current={sort} />
			<ShoppingList
				planId={id}
				sections={groupShoppingList(list.meals, sort)}
				emptyMessage={
					scope.kind === 'day'
						? 'No meals are planned for this day.'
						: 'Your shopping list is empty.'
				}
			/>
		</>
	);
}

function ShoppingListSkeleton() {
	return (
		<div className="grid gap-3">
			<Skeleton className="h-5 w-40" />
			<Skeleton className="h-10" />
			<Skeleton className="h-10" />
			<Skeleton className="h-10" />
		</div>
	);
}

export default function ShoppingListPage({
	params,
	searchParams
}: ShoppingListPageProps) {
	return (
		<main id="main" className="mx-auto grid w-full max-w-4xl gap-6 px-6 pb-6">
			<div className="grid justify-items-start gap-2">
				<Suspense fallback={<Skeleton className="h-7 w-28" />}>
					<BackLink params={params} searchParams={searchParams} />
				</Suspense>
				<h1 className="text-2xl font-semibold">Shopping list</h1>
			</div>
			<Suspense fallback={<ShoppingListSkeleton />}>
				<PlanShoppingList params={params} searchParams={searchParams} />
			</Suspense>
		</main>
	);
}
