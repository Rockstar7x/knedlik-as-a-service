import { ShoppingCartIcon } from 'lucide-react';
import Link from 'next/link';

import { MacroBar } from '@/components/macro-bar';
import { MealCard } from '@/components/meal-card';
import { buttonVariants } from '@/components/ui/button';
import { CATEGORY_LABELS, MEAL_TYPE_LABELS } from '@/lib/labels';
import { type Meal } from '@/lib/meals';
import { shoppingListHref } from '@/lib/validation/shopping-list';
import { formatDay } from '@/lib/week';

type DayPlanProps = {
	date: string;
	meals: Meal[];
	/** Without it (design page), the meals and shopping lists are not links. */
	planId?: string;
};

export function DayPlan({ date, meals, planId }: DayPlanProps) {
	const dayName = formatDay(date);

	if (meals.length === 0) {
		return (
			<section className="grid gap-2">
				<h2 className="text-lg font-semibold">{dayName}</h2>
				<p className="text-sm text-muted-foreground">
					No meals planned for this day.
				</p>
			</section>
		);
	}

	const totalKcal = meals.reduce((sum, meal) => sum + meal.kcal, 0);
	const totalProtein = meals.reduce((sum, meal) => sum + meal.protein, 0);
	const totalCarbs = meals.reduce((sum, meal) => sum + meal.carbs, 0);
	const totalFat = meals.reduce((sum, meal) => sum + meal.fat, 0);

	return (
		<section className="grid gap-4">
			<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
				<h2 className="text-lg font-semibold">{dayName}</h2>
				<div className="flex items-center gap-3">
					<span className="text-sm text-muted-foreground">
						{totalKcal} kcal
					</span>
					{planId && (
						<Link
							href={shoppingListHref(planId, { kind: 'day', date })}
							aria-label={`Shopping list for ${dayName}`}
							className={buttonVariants({ variant: 'outline', size: 'sm' })}
						>
							<ShoppingCartIcon />
							Shopping list
						</Link>
					)}
				</div>
			</div>
			<MacroBar protein={totalProtein} carbs={totalCarbs} fat={totalFat} />
			<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{meals.map(meal => (
					// The card is a link to the recipe, so the shopping list link sits
					// below it: links cannot be nested.
					<div key={meal.id} className="grid content-start gap-1">
						<MealCard
							mealType={meal.mealType}
							name={meal.name}
							category={CATEGORY_LABELS[meal.category]}
							preparationTime={meal.preparationTime}
							servings={meal.servings}
							kcal={meal.kcal}
							href={planId ? `/plans/${planId}/meals/${meal.id}` : undefined}
						/>
						{planId && (
							<Link
								href={shoppingListHref(planId, {
									kind: 'meal',
									mealId: meal.id
								})}
								aria-label={`Shopping list for ${MEAL_TYPE_LABELS[meal.mealType].toLowerCase()}: ${meal.name}`}
								className={buttonVariants({
									variant: 'ghost',
									size: 'sm',
									className: 'justify-self-start text-muted-foreground'
								})}
							>
								<ShoppingCartIcon />
								Shopping list
							</Link>
						)}
					</div>
				))}
			</div>
		</section>
	);
}
