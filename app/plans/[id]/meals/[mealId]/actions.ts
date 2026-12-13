'use server';

import { updateTag } from 'next/cache';
import { redirect, unstable_rethrow } from 'next/navigation';

import {
	AiError,
	aiErrorMessage,
	completeMealByName,
	type GeneratedMeal,
	suggestMeal
} from '@/lib/ai';
import { requireUser } from '@/lib/auth/dal';
import {
	getMealReplacementContext,
	type MealReplacementContext,
	replaceMeal
} from '@/lib/data/meals';
import { mealPlanTag } from '@/lib/data/tags';
import {
	type CompleteMealInput,
	completeMealInputSchema,
	type SuggestMealInput,
	suggestMealInputSchema
} from '@/lib/validation/meal-replacement';
import { isPlannableWeek } from '@/lib/week';

export type ReplaceMealResult = { formError?: string };

async function replaceMealWith(
	planId: string,
	mealId: string,
	generate: (context: MealReplacementContext) => Promise<GeneratedMeal>
): Promise<string | null> {
	const context = await getMealReplacementContext(planId, mealId);
	if (!context) {
		return 'This meal could not be found.';
	}

	if (!isPlannableWeek(context.weekStart, new Date())) {
		return 'Meals can only be replaced in plans for this week and the next one.';
	}

	try {
		const meal = await generate(context);
		await replaceMeal(planId, mealId, meal);
	} catch (error) {
		unstable_rethrow(error);
		if (error instanceof AiError) {
			return aiErrorMessage(error.code);
		}
		console.error('Error replacing meal:', error);
		return 'Could not replace the meal. Please try again.';
	}

	return null;
}

export async function completeMeal(
	input: CompleteMealInput
): Promise<ReplaceMealResult> {
	const parsed = completeMealInputSchema.safeParse(input);
	if (!parsed.success) {
		return { formError: 'This meal could not be found.' };
	}
	const { planId, mealId, mealName } = parsed.data;
	await requireUser(`/plans/${planId}/meals/${mealId}`);

	const formError = await replaceMealWith(planId, mealId, context =>
		completeMealByName({
			preferences: context.preferences,
			slot: context.slot,
			mealName
		})
	);
	if (formError) {
		return { formError };
	}

	updateTag(mealPlanTag(planId));
	redirect(`/plans/${planId}/meals/${mealId}`);
}

export async function suggestReplacement(
	input: SuggestMealInput
): Promise<ReplaceMealResult> {
	const parsed = suggestMealInputSchema.safeParse(input);
	if (!parsed.success) {
		return { formError: 'This meal could not be found.' };
	}
	const { planId, mealId, note } = parsed.data;
	await requireUser(`/plans/${planId}/meals/${mealId}`);

	const formError = await replaceMealWith(planId, mealId, context =>
		suggestMeal({
			preferences: context.preferences,
			slot: context.slot,
			currentMealName: context.currentMealName,
			otherMealNames: context.otherMealNames,
			note
		})
	);
	if (formError) {
		return { formError };
	}

	updateTag(mealPlanTag(planId));
	redirect(`/plans/${planId}/meals/${mealId}`);
}
