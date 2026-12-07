import 'server-only';
import type {
	CompleteMealByNameInput,
	GeneratePlanInput,
	MealSlot,
	PlanPreferences,
	SuggestMealInput
} from '@/lib/ai';
import {
	ALLERGEN_LABELS,
	APPLIANCE_LABELS,
	CATEGORY_LABELS,
	COOKING_SKILL_LABELS,
	DIET_LABELS,
	MEAL_TYPE_LABELS
} from '@/lib/labels';

// =============================================================================
// Prompts for the model. The output shape is enforced by the schema (see
// schema.ts, including its .describe() hints); the prompts carry the user's
// preferences and the rules that a schema cannot express.
// =============================================================================

export const SYSTEM_PROMPT = `You are the meal planner of Knedlík as a Service, a weekly meal planning app used mostly in the Czech Republic.

You create realistic home-cooked recipes that a person can buy in an ordinary Czech supermarket and cook in a normal kitchen.

Rules for every meal:
- Respect the diet, allergens and disliked ingredients strictly. Never use an excluded ingredient, not even as a garnish or in a sauce. Name every meal after what it really contains, and never mention an excluded ingredient in the name, not even as "free of" it: "Almond Butter Toast", not "Peanut Butter Toast" or "Peanut-Free Butter Toast".
- Use only the listed appliances. A recipe that needs an oven is not allowed if the oven is not listed.
- Ingredient quantities are for ALL servings together. Nutrition (kcal, protein, carbs, fat) is for ONE serving.
- Use only the units G, ML and PCS. Use G for solids, ML for liquids, PCS for countable items.
- Name ingredients generically, lowercase and singular ("onion", "chicken breast", "olive oil"), and use exactly the same name for the same ingredient in every meal, so the shopping list can merge them. Use the basic name without brand, packaging or variety: "coconut milk", not "canned coconut milk"; "rice", not "jasmine rice"; "chickpeas", not "canned chickpeas".
- Do not list water, salt or black pepper as ingredients; the steps may still use them.
- Steps are short, concrete and in order, one action per step, without numbering.
- Nutrition values are honest estimates for the listed quantities.
- Write everything in English. Czech dishes may keep their Czech name.`;

function describePreferences(preferences: PlanPreferences): string {
	const lines = [
		`Servings: ${preferences.servings}`,
		`Diet: ${DIET_LABELS[preferences.diet]}`,
		`Allergens to avoid: ${listOrNone(preferences.allergens.map(a => ALLERGEN_LABELS[a]))}`,
		`Disliked ingredients to avoid: ${listOrNone(preferences.dislikedIngredients)}`,
		`Available appliances: ${preferences.appliances.map(a => APPLIANCE_LABELS[a]).join(', ')}`,
		`Preferred categories: ${
			preferences.categories.length > 0
				? preferences.categories.map(c => CATEGORY_LABELS[c]).join(', ')
				: 'no preference, any category'
		}`,
		`Cooking skill: ${COOKING_SKILL_LABELS[preferences.cookingSkill]}`
	];
	if (preferences.maxPrepMinutes !== null) {
		lines.push(
			`Maximum preparation time per meal: ${preferences.maxPrepMinutes} minutes`
		);
	}
	if (preferences.dailyKcalTarget !== null) {
		lines.push(
			`Daily calorie target per person: about ${preferences.dailyKcalTarget} kcal for all planned meals of a day together`
		);
	}
	if (preferences.weeklyBudgetCzk !== null) {
		lines.push(
			`Weekly grocery budget: ${preferences.weeklyBudgetCzk} CZK for the whole plan, prefer affordable ingredients`
		);
	}
	return lines.map(line => `- ${line}`).join('\n');
}

function listOrNone(items: string[]): string {
	return items.length > 0 ? items.join(', ') : 'none';
}

const WEEKDAYS = [
	'Sunday',
	'Monday',
	'Tuesday',
	'Wednesday',
	'Thursday',
	'Friday',
	'Saturday'
];

function describeDate(isoDate: string): string {
	const weekday = WEEKDAYS[new Date(`${isoDate}T00:00:00Z`).getUTCDay()];
	return `${isoDate} (${weekday})`;
}

function describeSlot(slot: MealSlot): string {
	return `${MEAL_TYPE_LABELS[slot.mealType]} on ${describeDate(slot.date)}`;
}

function quote(text: string): string {
	return `"""\n${text.trim()}\n"""`;
}

export function generatePlanPrompt(input: GeneratePlanInput): string {
	const mealTypes = input.preferences.mealTypes
		.map(type => `${MEAL_TYPE_LABELS[type]} (${type})`)
		.join(', ');
	const slotCount = input.dates.length * input.preferences.mealTypes.length;

	return `Create a meal plan.

Preferences:
${describePreferences(input.preferences)}

Days to plan:
${input.dates.map(date => `- ${describeDate(date)}`).join('\n')}

Meals of the day to plan: ${mealTypes}

Return exactly ${slotCount} meals: one meal for every listed day and every listed meal of the day, no other days and no other meals.
Every meal has a different name; do not repeat a dish within the plan.
Mix the preferred categories over the week; a meal that fits none of them is fine now and then.
Reuse ingredients across meals where it makes sense, so less food is wasted.
Keep the week varied: do not build most meals around the same main ingredient, and do not serve the same kind of dish (for example oatmeal) on more than two days.
${
	input.note
		? `\nThe user's wishes for this week (follow them as long as they do not break the rules above; a wish like "use up the zucchini" means a few meals, not most of the week):\n${quote(input.note)}\n`
		: ''
}`;
}

export function suggestMealPrompt(input: SuggestMealInput): string {
	return `Suggest a different meal to replace one meal in a meal plan.

Preferences of the plan:
${describePreferences(input.preferences)}

Meal to replace: ${quote(input.currentMealName)}
Slot: ${describeSlot(input.slot)}

What the user wants to change (follow it as long as it does not break the rules):
${quote(input.note)}

Other meals already in the plan, do not suggest any of them:
${input.otherMealNames.length > 0 ? input.otherMealNames.map(name => `- ${name}`).join('\n') : '- none'}

Return one meal suitable for the slot that is clearly different from the meal being replaced.`;
}

export function completeMealByNamePrompt(
	input: CompleteMealByNameInput
): string {
	return `The user wants to cook a specific dish. Write its recipe.

Dish: ${quote(input.mealName)}
Slot: ${describeSlot(input.slot)}

Preferences of the plan:
${describePreferences(input.preferences)}

Keep the dish the user asked for and use its usual name. Adapt the recipe to the preferences where needed (for example a vegetarian version of a meat dish for a vegetarian diet, or a stovetop version when there is no oven), and mention the adaptation in the meal name, e.g. "Vegetarian goulash".`;
}
