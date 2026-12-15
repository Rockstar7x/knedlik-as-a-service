'use server';

import { updateTag } from 'next/cache';

import { type ActionResult } from '@/lib/action-result';
import {
	AiError,
	aiErrorMessage,
	completeMealByName,
	type GeneratedMeal,
	suggestMeal
} from '@/lib/ai';
import { getCurrentUser, SIGNED_OUT_ERROR } from '@/lib/auth/dal';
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

async function replaceMealWith(
	userId: string,
	planId: string,
	mealId: string,
	generate: (context: MealReplacementContext) => Promise<GeneratedMeal>
): Promise<string | null> {
	let context: MealReplacementContext | null;
	try {
		context = await getMealReplacementContext(userId, planId, mealId);
	} catch (error) {
		console.error('Error loading meal:', error);
		return 'Could not replace the meal. Please try again.';
	}
	if (!context) {
		return 'This meal could not be found.';
	}

	if (!isPlannableWeek(context.weekStart, new Date())) {
		return 'Meals can only be replaced in plans for this week and the next one.';
	}

	try {
		const meal = await generate(context);
		await replaceMeal(userId, planId, mealId, meal);
	} catch (error) {
		if (error instanceof AiError) {
			return aiErrorMessage(error.code);
		}
		console.error('Error replacing meal:', error);
		return 'Could not replace the meal. Please try again.';
	}

	return null;
}

export async function completeMealAction(
	input: CompleteMealInput
): Promise<ActionResult> {
	const user = await getCurrentUser();
	if (!user) {
		return { error: SIGNED_OUT_ERROR };
	}

	const parsed = completeMealInputSchema.safeParse(input);
	if (!parsed.success) {
		return { error: 'This meal could not be found.' };
	}
	const { planId, mealId, mealName } = parsed.data;

	const error = await replaceMealWith(user.id, planId, mealId, context =>
		completeMealByName({
			preferences: context.preferences,
			slot: context.slot,
			mealName
		})
	);
	if (error) {
		return { error };
	}

	updateTag(mealPlanTag(planId));
	return {};
}

export async function suggestReplacementAction(
	input: SuggestMealInput
): Promise<ActionResult> {
	const user = await getCurrentUser();
	if (!user) {
		return { error: SIGNED_OUT_ERROR };
	}

	const parsed = suggestMealInputSchema.safeParse(input);
	if (!parsed.success) {
		return { error: 'This meal could not be found.' };
	}
	const { planId, mealId, note } = parsed.data;

	const error = await replaceMealWith(user.id, planId, mealId, context =>
		suggestMeal({
			preferences: context.preferences,
			slot: context.slot,
			currentMealName: context.currentMealName,
			otherMealNames: context.otherMealNames,
			note
		})
	);
	if (error) {
		return { error };
	}

	updateTag(mealPlanTag(planId));
	return {};
}
