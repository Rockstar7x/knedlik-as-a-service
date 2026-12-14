'use server';

import { type ActionResult } from '@/lib/action-result';
import { AiError, aiErrorMessage, generateMealPlan } from '@/lib/ai';
import { getCurrentUser, SIGNED_OUT_ERROR } from '@/lib/auth/dal';
import { createMealPlan, PlanExistsError } from '@/lib/data/meal-plans';
import { getMyPreferences } from '@/lib/data/preferences';
import { type NewPlanValues, newPlanSchema } from '@/lib/validation/plan';
import { getPlanDates, isPlannableWeek } from '@/lib/week';

export async function generatePlan(
	input: NewPlanValues
): Promise<ActionResult<{ planId: string }>> {
	if (!(await getCurrentUser())) {
		return { error: SIGNED_OUT_ERROR };
	}

	const parsed = newPlanSchema.safeParse(input);
	if (!parsed.success) {
		return { error: 'Check the plan settings and try again.' };
	}

	const { week, note, mealTypes, categories, appliances, servings } =
		parsed.data;
	const today = new Date();

	if (!isPlannableWeek(week, today)) {
		return {
			error: 'Plans can only be created for this week and the next one.'
		};
	}

	const profilePreferences = await getMyPreferences(`/plans/new?week=${week}`);
	if (!profilePreferences) {
		return { error: 'Set up your preferences first.' };
	}

	const preferences = {
		...profilePreferences,
		mealTypes,
		categories,
		appliances,
		servings
	};
	let planId: string;

	try {
		const plan = await generateMealPlan({
			preferences,
			dates: getPlanDates(week, today),
			note
		});
		planId = await createMealPlan({ weekStart: week, note, preferences, plan });
	} catch (error) {
		if (error instanceof AiError) {
			return { error: aiErrorMessage(error.code) };
		}
		if (error instanceof PlanExistsError) {
			return { error: 'A plan for this week already exists.' };
		}
		console.error('Error generating meal plan:', error);
		return { error: 'Could not create the plan. Please try again.' };
	}

	return { planId };
}
