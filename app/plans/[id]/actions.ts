'use server';

import { updateTag } from 'next/cache';

import { type ActionResult } from '@/lib/action-result';
import { getCurrentUser, SIGNED_OUT_ERROR } from '@/lib/auth/dal';
import { deleteMyMealPlan } from '@/lib/data/meal-plans';
import { mealPlansTag, mealPlanTag } from '@/lib/data/tags';
import { isId } from '@/lib/validation/ids';

const NOT_FOUND = 'This meal plan could not be found.';

export async function deletePlanAction(planId: string): Promise<ActionResult> {
	const user = await getCurrentUser();
	if (!user) {
		return { error: SIGNED_OUT_ERROR };
	}
	if (!isId(planId)) {
		return { error: NOT_FOUND };
	}

	let deleted: boolean;
	try {
		deleted = await deleteMyMealPlan(user.id, planId);
	} catch (error) {
		console.error('Error deleting meal plan:', error);
		return { error: 'Could not delete the meal plan. Please try again.' };
	}
	if (!deleted) {
		return { error: NOT_FOUND };
	}

	updateTag(mealPlanTag(planId));
	updateTag(mealPlansTag(user.id));
	return {};
}
