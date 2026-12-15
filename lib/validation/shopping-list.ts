import { z } from 'zod';

import { type ShoppingListSort } from '@/lib/shopping-list';
import { isId } from '@/lib/validation/ids';

/** Which meals of a plan a shopping list is for. */
export type ShoppingListScope =
	| { kind: 'plan' }
	| { kind: 'day'; date: string }
	| { kind: 'meal'; mealId: string };

type SearchParams = { [key: string]: string | string[] | undefined };

const dateSchema = z.iso.date();

/**
 * ?date=YYYY-MM-DD -> one day, ?meal=<id> -> one meal, nothing -> the whole
 * plan. Null for a malformed or ambiguous query, so the page can show a 404.
 */
export function parseShoppingListScope(
	searchParams: SearchParams
): ShoppingListScope | null {
	const { date, meal } = searchParams;
	if (Array.isArray(date) || Array.isArray(meal)) return null;
	if (date !== undefined && meal !== undefined) return null;

	if (date !== undefined) {
		return dateSchema.safeParse(date).success ? { kind: 'day', date } : null;
	}
	if (meal !== undefined) {
		return isId(meal) ? { kind: 'meal', mealId: meal } : null;
	}
	return { kind: 'plan' };
}

/**
 * Sort orders that make sense for a list: a day has no days to group by and
 * one meal has nothing to group at all. The first one is the default.
 */
export function shoppingListSorts(
	scope: ShoppingListScope
): ShoppingListSort[] {
	switch (scope.kind) {
		case 'plan':
			return ['name', 'day', 'meal'];
		case 'day':
			return ['name', 'meal'];
		case 'meal':
			return ['name'];
	}
}

/** ?sort=day|meal; anything else (or a sort the list lacks) -> by name. */
export function parseShoppingListSort(
	searchParams: SearchParams,
	scope: ShoppingListScope
): ShoppingListSort {
	const { sort } = searchParams;
	return shoppingListSorts(scope).find(option => option === sort) ?? 'name';
}

export const toggleShoppingItemSchema = z.object({
	planId: z.guid(),
	ingredientIds: z.array(z.guid()).min(1).max(500),
	checked: z.boolean()
});

export type ToggleShoppingItemInput = z.infer<typeof toggleShoppingItemSchema>;

/** URL of a shopping list. */
export function shoppingListHref(
	planId: string,
	scope: ShoppingListScope,
	sort: ShoppingListSort = 'name'
) {
	const query = new URLSearchParams();
	if (scope.kind === 'day') query.set('date', scope.date);
	if (scope.kind === 'meal') query.set('meal', scope.mealId);
	if (sort !== 'name') query.set('sort', sort);

	const search = query.toString();
	return `/plans/${planId}/shopping-list${search ? `?${search}` : ''}`;
}
