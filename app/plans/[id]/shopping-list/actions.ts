'use server';

import { updateTag } from 'next/cache';

import { type ActionResult } from '@/lib/action-result';
import { getCurrentUser, SIGNED_OUT_ERROR } from '@/lib/auth/dal';
import { setMyIngredientsChecked } from '@/lib/data/shopping-items';
import { shoppingListTag } from '@/lib/data/tags';
import {
	type ToggleShoppingItemInput,
	toggleShoppingItemSchema
} from '@/lib/validation/shopping-list';

export async function toggleShoppingItemAction(
	input: ToggleShoppingItemInput
): Promise<ActionResult> {
	const user = await getCurrentUser();
	if (!user) {
		return { error: SIGNED_OUT_ERROR };
	}

	const parsed = toggleShoppingItemSchema.safeParse(input);
	if (!parsed.success) {
		return { error: 'Could not save the item. Please try again.' };
	}
	const { planId, ingredientIds, checked } = parsed.data;

	try {
		const updated = await setMyIngredientsChecked(
			user.id,
			planId,
			ingredientIds,
			checked
		);
		if (!updated) {
			return { error: 'This item no longer exists. Reload the page.' };
		}
	} catch (error) {
		console.error('Error saving shopping item:', error);
		return { error: 'Could not save the item. Please try again.' };
	}

	updateTag(shoppingListTag(planId));
	return {};
}
