'use server';

import { refresh } from 'next/cache';
import { z } from 'zod';

import { type ActionResult } from '@/lib/action-result';
import { getCurrentUser, SIGNED_OUT_ERROR } from '@/lib/auth/dal';
import { setMyIngredientsChecked } from '@/lib/data/shopping-items';

const argsSchema = z.tuple([
	z.string(),
	z.array(z.string()).min(1).max(500),
	z.boolean()
]);

export async function toggleShoppingItem(
	planId: string,
	ingredientIds: string[],
	checked: boolean
): Promise<ActionResult> {
	if (!(await getCurrentUser())) {
		return { error: SIGNED_OUT_ERROR };
	}

	const parsed = argsSchema.safeParse([planId, ingredientIds, checked]);
	if (!parsed.success) {
		return { error: 'Could not save the item. Please try again.' };
	}

	try {
		const updated = await setMyIngredientsChecked(...parsed.data);
		if (!updated) {
			return { error: 'This item no longer exists. Reload the page.' };
		}
	} catch (error) {
		console.error('Error saving shopping item:', error);
		return { error: 'Could not save the item. Please try again.' };
	}

	refresh();
	return {};
}
