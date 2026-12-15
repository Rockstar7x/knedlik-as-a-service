import type { PreferencesDTO } from '@/lib/data/preferences';
import type { PreferencesValues } from '@/lib/validation/preferences';

export const FIRST_TIME_DEFAULTS: PreferencesValues = {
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

export function toFormValues(preferences: PreferencesDTO): PreferencesValues {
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
