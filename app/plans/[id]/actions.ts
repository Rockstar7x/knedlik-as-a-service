'use server';

import { updateTag } from 'next/cache';
import { redirect, unstable_rethrow } from 'next/navigation';

import { requireUser } from '@/lib/auth/dal';
import { deleteMyMealPlan } from '@/lib/data/meal-plans';
import { mealPlanTag } from '@/lib/data/tags';
import { isId } from '@/lib/validation/ids';

export type DeletePlanResult = { formError?: string };

export async function deletePlan(planId: string): Promise<DeletePlanResult> {
	if (!isId(planId)) {
		return { formError: 'This meal plan could not be found.' };
	}
	await requireUser(`/plans/${planId}`);

	let deleted: boolean;
	try {
		deleted = await deleteMyMealPlan(planId);
	} catch (error) {
		unstable_rethrow(error);
		console.error('Error deleting meal plan:', error);
		return { formError: 'Could not delete the meal plan. Please try again.' };
	}
	if (!deleted) {
		return { formError: 'This meal plan could not be found.' };
	}

	updateTag(mealPlanTag(planId));
	redirect('/plans');
}
