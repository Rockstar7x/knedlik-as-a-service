import { normalizeIngredientName } from '@/lib/ai/schema';
import { MEAL_TYPE_LABELS } from '@/lib/labels';
import {
	MEAL_TYPE_ORDER,
	type MealType,
	type ShoppingItem,
	type Unit
} from '@/lib/meals';
import { formatDay } from '@/lib/week';

// Shopping lists are not stored: each one (whole plan, one day, one meal) is
// computed from the ingredients of its meals. Checks are stored per
// ingredient (meal_ingredients.checked), so all lists agree with each other.

export type ShoppingIngredient = {
	id: string;
	name: string;
	quantity: number;
	unit: Unit;
	checked: boolean;
};

export type ShoppingMeal = {
	id: string;
	date: string;
	mealType: MealType;
	name: string;
	ingredients: ShoppingIngredient[];
};

/**
 * name: one alphabetical list, every ingredient merged.
 * day: a section per day, merged within the day.
 * meal: a section per meal.
 */
export type ShoppingListSort = 'name' | 'day' | 'meal';

export type ShoppingListSection = {
	key: string;
	/** Null for the single section of an alphabetical list. */
	title: string | null;
	items: ShoppingItem[];
};

/** "onion" + G -> one key, shared by all lists. */
export function shoppingItemKey(ingredient: { name: string; unit: Unit }) {
	return `${normalizeIngredientName(ingredient.name)}|${ingredient.unit}`;
}

/** Merges ingredients with the same name and unit, sorted by name. */
export function mergeIngredients(
	ingredients: ShoppingIngredient[]
): ShoppingItem[] {
	const items = new Map<string, ShoppingItem & { checkedCount: number }>();

	for (const ingredient of ingredients) {
		const key = shoppingItemKey(ingredient);
		const item = items.get(key) ?? {
			id: key,
			name: normalizeIngredientName(ingredient.name),
			quantity: 0,
			unit: ingredient.unit,
			ingredientIds: [],
			checked: false,
			partlyChecked: false,
			checkedCount: 0
		};
		item.quantity += ingredient.quantity;
		item.ingredientIds.push(ingredient.id);
		if (ingredient.checked) item.checkedCount += 1;
		items.set(key, item);
	}

	return [...items.values()]
		.map(({ checkedCount, ...item }) => ({
			...item,
			checked: checkedCount === item.ingredientIds.length,
			partlyChecked:
				checkedCount > 0 && checkedCount < item.ingredientIds.length
		}))
		.toSorted((a, b) => a.name.localeCompare(b.name, 'en'));
}

/**
 * Splits the shopping list of some meals into sections. Items are merged only
 * within a section, so the same ingredient can show up in several sections,
 * each with its own quantity and check. Empty sections are left out.
 */
export function groupShoppingList(
	meals: ShoppingMeal[],
	sort: ShoppingListSort
): ShoppingListSection[] {
	const sorted = meals.toSorted(
		(a, b) =>
			a.date.localeCompare(b.date) ||
			MEAL_TYPE_ORDER.indexOf(a.mealType) - MEAL_TYPE_ORDER.indexOf(b.mealType)
	);

	let sections: ShoppingListSection[];
	switch (sort) {
		case 'name':
			sections = [
				{
					key: 'all',
					title: null,
					items: mergeIngredients(sorted.flatMap(meal => meal.ingredients))
				}
			];
			break;
		case 'day': {
			const dates = [...new Set(sorted.map(meal => meal.date))];
			sections = dates.map(date => ({
				key: date,
				title: formatDay(date),
				items: mergeIngredients(
					sorted
						.filter(meal => meal.date === date)
						.flatMap(meal => meal.ingredients)
				)
			}));
			break;
		}
		case 'meal':
			sections = sorted.map(meal => ({
				key: meal.id,
				title: `${formatDay(meal.date)} · ${MEAL_TYPE_LABELS[meal.mealType]} · ${meal.name}`,
				items: mergeIngredients(meal.ingredients)
			}));
			break;
	}

	return sections.filter(section => section.items.length > 0);
}
