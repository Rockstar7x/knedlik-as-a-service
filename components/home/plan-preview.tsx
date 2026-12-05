import { CheckIcon } from 'lucide-react';

import { MacroBar } from '@/components/macro-bar';
import { MealCard } from '@/components/meal-card';
import { Badge } from '@/components/ui/badge';
import { CATEGORY_LABELS } from '@/lib/labels';
import { type Category, type MealType } from '@/lib/meals';

// A made-up day, so visitors see what a plan looks like before signing up.
// Built from the same components as the real plan detail.

type SampleMeal = {
	mealType: MealType;
	name: string;
	category: Category;
	preparationTime: number;
	kcal: number;
	protein: number;
	carbs: number;
	fat: number;
};

const SAMPLE_MEALS: SampleMeal[] = [
	{
		mealType: 'BREAKFAST',
		name: 'Oatmeal with banana and peanut butter',
		category: 'QUICK',
		preparationTime: 10,
		kcal: 480,
		protein: 16,
		carbs: 70,
		fat: 15
	},
	{
		mealType: 'LUNCH',
		name: 'Czech lentil soup',
		category: 'CZECH_CLASSIC',
		preparationTime: 40,
		kcal: 420,
		protein: 20,
		carbs: 62,
		fat: 9
	},
	{
		mealType: 'DINNER',
		name: 'Baked salmon with potatoes',
		category: 'FAMILY_CLASSIC',
		preparationTime: 35,
		kcal: 580,
		protein: 36,
		carbs: 45,
		fat: 27
	}
];

const SAMPLE_SHOPPING = [
	{ name: 'rolled oats', quantity: '120 g', checked: true },
	{ name: 'brown lentils', quantity: '160 g', checked: true },
	{ name: 'salmon fillet', quantity: '300 g', checked: false },
	{ name: 'potato', quantity: '700 g', checked: false }
];

const SERVINGS = 2;

export function PlanPreview() {
	const total = SAMPLE_MEALS.reduce(
		(sum, meal) => ({
			kcal: sum.kcal + meal.kcal,
			protein: sum.protein + meal.protein,
			carbs: sum.carbs + meal.carbs,
			fat: sum.fat + meal.fat
		}),
		{ kcal: 0, protein: 0, carbs: 0, fat: 0 }
	);

	return (
		<section aria-labelledby="plan-preview" className="grid gap-6">
			<div className="grid gap-1">
				<h2 id="plan-preview" className="text-2xl font-semibold tracking-tight">
					A day with KaaS
				</h2>
				<p className="text-muted-foreground">
					This is what one day of a generated plan looks like.
				</p>
			</div>

			<div className="grid gap-6 rounded-2xl bg-muted/60 p-4 ring-1 ring-foreground/5 sm:p-6 lg:grid-cols-[1fr_16rem]">
				<div className="grid content-start gap-4">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<div className="flex items-center gap-2">
							<h3 className="text-lg font-semibold">Wednesday</h3>
							<Badge variant="outline">Example</Badge>
						</div>
						<span className="text-sm text-muted-foreground">
							{total.kcal} kcal per person
						</span>
					</div>
					<MacroBar
						protein={total.protein}
						carbs={total.carbs}
						fat={total.fat}
					/>
					<div className="grid gap-4 sm:grid-cols-3">
						{SAMPLE_MEALS.map(meal => (
							<MealCard
								key={meal.mealType}
								mealType={meal.mealType}
								name={meal.name}
								category={CATEGORY_LABELS[meal.category]}
								preparationTime={meal.preparationTime}
								servings={SERVINGS}
								kcal={meal.kcal}
							/>
						))}
					</div>
				</div>

				<div className="grid content-start gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
					<div className="grid gap-0.5">
						<h3 className="font-medium">Shopping list</h3>
						<p className="text-xs text-muted-foreground">
							Merged from every meal of the week
						</p>
					</div>
					<ul className="grid gap-2 text-sm">
						{SAMPLE_SHOPPING.map(item => (
							<li key={item.name} className="flex items-center gap-2">
								<span
									className={
										item.checked
											? 'flex size-4 items-center justify-center rounded-sm bg-primary text-primary-foreground'
											: 'size-4 rounded-sm ring-1 ring-input'
									}
									aria-hidden
								>
									{item.checked && <CheckIcon className="size-3" />}
								</span>
								<span
									className={
										item.checked
											? 'flex-1 text-muted-foreground line-through'
											: 'flex-1'
									}
								>
									{item.name}
								</span>
								<span className="text-muted-foreground">{item.quantity}</span>
							</li>
						))}
					</ul>
				</div>
			</div>
		</section>
	);
}
