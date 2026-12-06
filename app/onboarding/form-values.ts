import type { PreferencesDTO } from '@/lib/data/preferences';

import type { PreferencesFormValues } from './actions';

/** Starting values for someone who has not saved preferences yet. */
export const FIRST_TIME_DEFAULTS: PreferencesFormValues = {
	mealTypes: ['LUNCH', 'DINNER'],
	categories: [],
	appliances: ['STOVE'],
	servings: '2',
	diet: 'OMNIVORE',
	allergens: [],
	dislikedIngredients: '',
	maxPrepMinutes: '',
	dailyKcalTarget: '',
	cookingSkill: 'BEGINNER',
	weeklyBudgetCzk: ''
};

/** Saved preferences -> values the form inputs understand. */
export function toFormValues(
	preferences: PreferencesDTO
): PreferencesFormValues {
	const text = (value: number | null) => (value === null ? '' : String(value));
	return {
		...preferences,
		servings: String(preferences.servings),
		dislikedIngredients: preferences.dislikedIngredients.join(', '),
		maxPrepMinutes: text(preferences.maxPrepMinutes),
		dailyKcalTarget: text(preferences.dailyKcalTarget),
		weeklyBudgetCzk: text(preferences.weeklyBudgetCzk)
	};
}
