'use server';

import { redirect, unstable_rethrow } from 'next/navigation';

import { AiError, aiErrorMessage, generateMealPlan } from '@/lib/ai';
import { requireUser } from '@/lib/auth/dal';
import { createMealPlan, PlanExistsError } from '@/lib/data/meal-plans';
import { getMyPreferences } from '@/lib/data/preferences';
import { type NewPlanValues, newPlanSchema } from '@/lib/validation/plan';
import { getPlanDates, isPlannableWeek } from '@/lib/week';

export type GeneratePlanResult = { formError?: string };

export async function generatePlan(
	input: NewPlanValues
): Promise<GeneratePlanResult> {
	const parsed = newPlanSchema.safeParse(input);
	if (!parsed.success) {
		return { formError: 'Check the plan settings and try again.' };
	}

	const { week, note, mealTypes, categories, appliances, servings } =
		parsed.data;
	const today = new Date();
	await requireUser(`/plans/new?week=${week}`);

	if (!isPlannableWeek(week, today)) {
		return {
			formError: 'Plans can only be created for this week and the next one.'
		};
	}

	const profilePreferences = await getMyPreferences(`/plans/new?week=${week}`);
	if (!profilePreferences) {
		redirect('/onboarding');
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
		unstable_rethrow(error);
		if (error instanceof AiError) {
			return { formError: aiErrorMessage(error.code) };
		}
		if (error instanceof PlanExistsError) {
			return { formError: 'A plan for this week already exists.' };
		}
		console.error('Error generating meal plan:', error);
		return { formError: 'Could not create the plan. Please try again.' };
	}

	// ?created=1 makes the plan page confirm the new plan with a toast.
	redirect(`/plans/${planId}?created=1`);
}
