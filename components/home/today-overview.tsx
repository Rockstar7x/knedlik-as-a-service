import { CalendarPlusIcon, ShoppingBasketIcon } from 'lucide-react';
import Link from 'next/link';

import { MacroBar } from '@/components/macro-bar';
import { MealCard } from '@/components/meal-card';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getMyMealPlan, getMyMealPlans } from '@/lib/data/meal-plans';
import { getMyShoppingList } from '@/lib/data/shopping-items';
import { CATEGORY_LABELS } from '@/lib/labels';
import { groupMealsByDay, type Meal, type ShoppingItem } from '@/lib/meals';
import { mergeIngredients } from '@/lib/shopping-list';
import { shoppingListHref } from '@/lib/validation/shopping-list';
import { addDays, formatDay, getWeekStart } from '@/lib/week';

/**
 * The signed-in user's day at a glance: today's meals from this week's plan
 * and how far today's shopping list is. Offers to create the plan if there is none.
 */
export async function TodayOverview() {
	const plans = await getMyMealPlans('/');

	const now = new Date();
	const thisWeek = getWeekStart(now);
	const summary = plans.find(plan => plan.weekStart === thisWeek);

	if (!summary) {
		return <NoPlanThisWeek weekStart={thisWeek} />;
	}

	// Today's date as the plan stores it: the matching day of this week.
	const daysSinceMonday = (now.getDay() + 6) % 7;
	const today = addDays(thisWeek, daysSinceMonday);

	// Only today's shopping: the card belongs to today's overview.
	const [plan, shoppingList] = await Promise.all([
		getMyMealPlan(summary.id),
		getMyShoppingList(summary.id, { kind: 'day', date: today })
	]);
	if (!plan) {
		return <NoPlanThisWeek weekStart={thisWeek} />;
	}

	const meals =
		groupMealsByDay(plan.weekStart, plan.meals).find(day => day.date === today)
			?.meals ?? [];

	return (
		<TodayOverviewView
			planId={plan.id}
			today={today}
			meals={meals}
			shoppingList={
				shoppingList
					? mergeIngredients(
							shoppingList.meals.flatMap(meal => meal.ingredients)
						)
					: []
			}
		/>
	);
}

type TodayOverviewViewProps = {
	planId: string;
	today: string;
	meals: Meal[];
	shoppingList: ShoppingItem[];
};

/** The markup of TodayOverview, without data loading. */
export function TodayOverviewView({
	planId,
	today,
	meals,
	shoppingList
}: TodayOverviewViewProps) {
	const total = meals.reduce(
		(sum, meal) => ({
			kcal: sum.kcal + meal.kcal,
			protein: sum.protein + meal.protein,
			carbs: sum.carbs + meal.carbs,
			fat: sum.fat + meal.fat
		}),
		{ kcal: 0, protein: 0, carbs: 0, fat: 0 }
	);

	const items = shoppingList;
	const checkedCount = items.filter(item => item.checked).length;

	return (
		<section aria-labelledby="today" className="grid gap-6">
			<div className="flex flex-wrap items-end justify-between gap-2">
				<div className="grid gap-1">
					<p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
						Today
					</p>
					<h2 id="today" className="text-2xl font-semibold tracking-tight">
						{formatDay(today)}
					</h2>
				</div>
				<Link
					href={`/plans/${planId}`}
					className={buttonVariants({ variant: 'ghost', size: 'sm' })}
				>
					Whole week →
				</Link>
			</div>

			<div className="grid gap-6 lg:grid-cols-[1fr_16rem]">
				<div className="grid content-start gap-4">
					{meals.length === 0 ? (
						<p className="rounded-xl bg-card p-5 text-muted-foreground ring-1 ring-foreground/10">
							Nothing is planned for today. Your plan covers other days of this
							week.
						</p>
					) : (
						<>
							<div className="flex items-center justify-between text-sm text-muted-foreground">
								<span>
									{meals.length} {meals.length === 1 ? 'meal' : 'meals'}
								</span>
								<span>{total.kcal} kcal per person</span>
							</div>
							<MacroBar
								protein={total.protein}
								carbs={total.carbs}
								fat={total.fat}
							/>
							<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
								{meals.map(meal => (
									<MealCard
										key={meal.id}
										mealType={meal.mealType}
										name={meal.name}
										category={CATEGORY_LABELS[meal.category]}
										preparationTime={meal.preparationTime}
										servings={meal.servings}
										kcal={meal.kcal}
										href={`/plans/${planId}/meals/${meal.id}`}
									/>
								))}
							</div>
						</>
					)}
				</div>

				<Link
					href={shoppingListHref(planId, { kind: 'day', date: today })}
					className="group grid content-start gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10 transition-shadow outline-none hover:ring-primary/50 focus-visible:ring-3 focus-visible:ring-ring/50"
				>
					<div className="flex items-center gap-2">
						<ShoppingBasketIcon
							className="size-4 text-muted-foreground"
							aria-hidden
						/>
						<h3 className="font-medium group-hover:text-primary">
							Today's shopping
						</h3>
					</div>
					{items.length === 0 ? (
						<p className="text-sm text-muted-foreground">
							Nothing to buy for today.
						</p>
					) : (
						<>
							<p className="text-sm">
								<span className="text-2xl font-semibold">{checkedCount}</span>
								<span className="text-muted-foreground">
									{' '}
									of {items.length} items ready
								</span>
							</p>
							<progress
								value={checkedCount}
								max={items.length}
								aria-label="Today's shopping progress"
								className="h-2 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-chart-2 [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-chart-2"
							/>
							<p className="text-xs text-muted-foreground">
								{checkedCount === items.length
									? 'Everything is ready.'
									: `${items.length - checkedCount} left to buy or check.`}
							</p>
						</>
					)}
				</Link>
			</div>
		</section>
	);
}

function NoPlanThisWeek({ weekStart }: { weekStart: string }) {
	return (
		<section
			aria-labelledby="today"
			className="flex flex-col items-start gap-4 rounded-2xl bg-accent/60 p-6 sm:flex-row sm:items-center sm:justify-between"
		>
			<div className="flex items-start gap-3">
				<CalendarPlusIcon
					className="mt-0.5 size-5 shrink-0 text-accent-foreground"
					aria-hidden
				/>
				<div className="grid gap-1">
					<h2 id="today" className="font-semibold">
						No plan for this week yet
					</h2>
					<p className="text-sm text-muted-foreground">
						We plan from today until Sunday, using your preferences.
					</p>
				</div>
			</div>
			<Link href={`/plans/new?week=${weekStart}`} className={buttonVariants()}>
				Plan this week
			</Link>
		</section>
	);
}

/** Same layout as TodayOverview with meals, so nothing jumps when it loads. */
export function TodayOverviewSkeleton() {
	return (
		<div className="grid gap-6">
			<div className="grid gap-2">
				<Skeleton className="h-4 w-16" />
				<Skeleton className="h-8 w-48" />
			</div>
			<div className="grid gap-6 lg:grid-cols-[1fr_16rem]">
				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					<Skeleton className="h-32 rounded-xl" />
					<Skeleton className="h-32 rounded-xl" />
					<Skeleton className="h-32 rounded-xl" />
				</div>
				<Skeleton className="h-32 rounded-xl" />
			</div>
		</div>
	);
}
