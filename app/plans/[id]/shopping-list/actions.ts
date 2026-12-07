'use server';

import { refresh } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { z } from 'zod';

import { setMyIngredientsChecked } from '@/lib/data/shopping-items';

export type ToggleShoppingItemResult = { error?: string };

// Server actions are public endpoints, so the arguments are checked at runtime
// even though TypeScript already types them.
const argsSchema = z.tuple([
	z.string(),
	z.array(z.string()).min(1).max(500),
	z.boolean()
]);

/**
 * Saves whether a shopping item is bought: checks or unchecks all the
 * ingredients merged into it.
 */
export async function toggleShoppingItem(
	planId: string,
	ingredientIds: string[],
	checked: boolean
): Promise<ToggleShoppingItemResult> {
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
		unstable_rethrow(error);
		console.error('Error saving shopping item:', error);
		return { error: 'Could not save the item. Please try again.' };
	}

	// Re-render the list with the saved values, so the optimistic state and the
	// server state agree.
	refresh();
	return {};
}
