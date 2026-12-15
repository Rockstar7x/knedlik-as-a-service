import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { DayPlan } from '@/components/day-plan';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getMyMealPlan } from '@/lib/data/meal-plans';
import { groupMealsByDay } from '@/lib/meals';
import { formatWeek } from '@/lib/week';

import { DeletePlanButton } from './delete-plan-button';

type MealPlanPageProps = PageProps<'/plans/[id]'>;

export async function generateMetadata({
	params
}: MealPlanPageProps): Promise<Metadata> {
	const { id } = await params;
	const plan = await getMyMealPlan(id);
	return {
		title: plan ? `Meal plan ${formatWeek(plan.weekStart)}` : 'Meal plan'
	};
}

async function PlanHeader({ params }: { params: MealPlanPageProps['params'] }) {
	const { id } = await params;
	const plan = await getMyMealPlan(id);

	if (!plan) {
		return null;
	}

	return (
		<>
			<div className="flex flex-wrap gap-2">
				<Link
					href={`/plans/${plan.id}/shopping-list`}
					className={buttonVariants({ variant: 'outline' })}
				>
					Shopping list
				</Link>
				<DeletePlanButton planId={plan.id} />
			</div>
			<p className="order-last basis-full text-sm text-muted-foreground">
				{formatWeek(plan.weekStart)}
			</p>
		</>
	);
}

async function WeekPlan({ params }: { params: MealPlanPageProps['params'] }) {
	const { id } = await params;
	const plan = await getMyMealPlan(id);

	if (!plan) {
		notFound();
	}

	return groupMealsByDay(plan.weekStart, plan.meals).map(day => (
		<DayPlan
			key={day.date}
			date={day.date}
			meals={day.meals}
			planId={plan.id}
		/>
	));
}

function WeekPlanSkeleton() {
	return (
		<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			<Skeleton className="h-28 rounded-xl" />
			<Skeleton className="h-28 rounded-xl" />
			<Skeleton className="h-28 rounded-xl" />
		</div>
	);
}

export default function MealPlanPage({ params }: MealPlanPageProps) {
	return (
		<main id="main" className="mx-auto grid w-full max-w-4xl gap-8 px-6 pb-6">
			<div className="grid gap-2">
				<Link
					href="/plans"
					className={buttonVariants({
						variant: 'ghost',
						size: 'sm',
						className: 'justify-self-start'
					})}
				>
					← All plans
				</Link>
				<div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
					<h1 className="text-2xl font-semibold">Meal plan</h1>
					<Suspense fallback={<Skeleton className="h-8 w-56" />}>
						<PlanHeader params={params} />
					</Suspense>
				</div>
			</div>
			<Suspense fallback={<WeekPlanSkeleton />}>
				<WeekPlan params={params} />
			</Suspense>
		</main>
	);
}
