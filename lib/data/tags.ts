export function profileTag(userId: string) {
	return `profile-${userId}`;
}

export function preferencesTag(userId: string) {
	return `preferences-${userId}`;
}

export function mealPlansTag(userId: string) {
	return `meal-plans-${userId}`;
}

export function mealPlanTag(planId: string) {
	return `meal-plan-${planId}`;
}

export function shoppingListTag(planId: string) {
	return `shopping-list-${planId}`;
}
