import { getMyMealPlan, getMyMealPlans } from '@/lib/data/meal-plans';
import { getMyShoppingList } from '@/lib/data/shopping-items';
import { groupMealsByDay } from '@/lib/meals';
import { mergeIngredients } from '@/lib/shopping-list';
import { addDays, getWeekStart } from '@/lib/week';

import { NoPlanThisWeek } from './no-plan-this-week';
import { TodayOverviewView } from './today-overview-view';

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
