import "server-only";
import type {
  CompleteMealByNameInput,
  GeneratePlanInput,
  SuggestMealInput,
} from "@/lib/ai";
import type {
  GeneratedMeal,
  GeneratedPlan,
  GeneratedPlanMeal,
} from "@/lib/ai/schema";
import { type MealType } from "@/lib/meals";

// =============================================================================
// Mock AI responses, used until a real model is connected.
//
// They have exactly the shape the real model will return, so code built on
// them keeps working. Limits of the mock: it ignores diet, allergens,
// appliances and the note, and repeats meals within a week.
// =============================================================================

const DELAY_MS = 1500;
const SAMPLES: Record<MealType, GeneratedMeal[]> = {
  BREAKFAST: [
    {
      name: "Oatmeal with banana and peanut butter",
      category: "QUICK",
      prepMinutes: 10,
      kcal: 480,
      protein: 16,
      carbs: 70,
      fat: 15,
      ingredients: [
        { name: "rolled oats", quantity: 60, unit: "G" },
        { name: "milk", quantity: 250, unit: "ML" },
        { name: "banana", quantity: 1, unit: "PCS" },
        { name: "peanut butter", quantity: 15, unit: "G" },
      ],
      steps: [
        "Bring the milk to a simmer in a small pot.",
        "Stir in the oats and cook for 5 minutes, stirring often.",
        "Slice the banana and serve the oatmeal topped with banana and peanut butter.",
      ],
    },
    {
      name: "Scrambled eggs on toast",
      category: "HIGH_PROTEIN",
      prepMinutes: 10,
      kcal: 450,
      protein: 24,
      carbs: 32,
      fat: 25,
      ingredients: [
        { name: "egg", quantity: 3, unit: "PCS" },
        { name: "bread", quantity: 80, unit: "G" },
        { name: "butter", quantity: 10, unit: "G" },
        { name: "chives", quantity: 5, unit: "G" },
      ],
      steps: [
        "Whisk the eggs with a pinch of salt.",
        "Melt the butter in a pan over low heat and add the eggs.",
        "Stir slowly until just set, then sprinkle with chopped chives.",
        "Serve on toasted bread.",
      ],
    },
    {
      name: "Greek yogurt with berries and honey",
      category: "LOW_CALORIE",
      prepMinutes: 5,
      kcal: 320,
      protein: 20,
      carbs: 40,
      fat: 8,
      ingredients: [
        { name: "greek yogurt", quantity: 200, unit: "G" },
        { name: "mixed berries", quantity: 100, unit: "G" },
        { name: "rolled oats", quantity: 20, unit: "G" },
        { name: "honey", quantity: 10, unit: "G" },
      ],
      steps: [
        "Spoon the yogurt into a bowl.",
        "Top with the berries and oats and drizzle with honey.",
      ],
    },
  ],
  LUNCH: [
    {
      name: "Czech lentil soup",
      category: "CZECH_CLASSIC",
      prepMinutes: 40,
      kcal: 420,
      protein: 20,
      carbs: 62,
      fat: 9,
      ingredients: [
        { name: "brown lentils", quantity: 80, unit: "G" },
        { name: "potato", quantity: 100, unit: "G" },
        { name: "onion", quantity: 0.5, unit: "PCS" },
        { name: "garlic", quantity: 1, unit: "PCS" },
        { name: "olive oil", quantity: 10, unit: "ML" },
        { name: "vinegar", quantity: 5, unit: "ML" },
      ],
      steps: [
        "Fry the chopped onion in the oil until soft.",
        "Add the rinsed lentils, diced potato and water to cover by a few centimetres.",
        "Simmer for 30 minutes until the lentils are tender.",
        "Stir in crushed garlic and vinegar, season with salt and pepper.",
      ],
    },
    {
      name: "Chicken rice bowl with broccoli",
      category: "HIGH_PROTEIN",
      prepMinutes: 25,
      kcal: 560,
      protein: 45,
      carbs: 64,
      fat: 12,
      ingredients: [
        { name: "chicken breast", quantity: 150, unit: "G" },
        { name: "rice", quantity: 75, unit: "G" },
        { name: "broccoli", quantity: 100, unit: "G" },
        { name: "soy sauce", quantity: 15, unit: "ML" },
        { name: "garlic", quantity: 1, unit: "PCS" },
        { name: "olive oil", quantity: 10, unit: "ML" },
      ],
      steps: [
        "Cook the rice according to the package.",
        "Cut the chicken into strips and fry in the oil for 6 to 8 minutes.",
        "Add the broccoli florets and crushed garlic and fry for 3 more minutes.",
        "Pour over the soy sauce and serve on the rice.",
      ],
    },
    {
      name: "Chickpea curry with rice",
      category: "HEALTHY_COMFORT",
      prepMinutes: 30,
      kcal: 590,
      protein: 18,
      carbs: 75,
      fat: 23,
      ingredients: [
        { name: "chickpeas", quantity: 120, unit: "G" },
        { name: "coconut milk", quantity: 100, unit: "ML" },
        { name: "chopped tomatoes", quantity: 100, unit: "G" },
        { name: "onion", quantity: 0.5, unit: "PCS" },
        { name: "garlic", quantity: 1, unit: "PCS" },
        { name: "curry powder", quantity: 5, unit: "G" },
        { name: "rice", quantity: 60, unit: "G" },
      ],
      steps: [
        "Cook the rice according to the package.",
        "Fry the chopped onion and garlic until soft, then stir in the curry powder.",
        "Add the tomatoes, coconut milk and drained chickpeas.",
        "Simmer for 15 minutes and serve with the rice.",
      ],
    },
  ],
  DINNER: [
    {
      name: "Baked salmon with potatoes",
      category: "FAMILY_CLASSIC",
      prepMinutes: 35,
      kcal: 580,
      protein: 36,
      carbs: 45,
      fat: 27,
      ingredients: [
        { name: "salmon fillet", quantity: 150, unit: "G" },
        { name: "potato", quantity: 250, unit: "G" },
        { name: "lemon", quantity: 0.5, unit: "PCS" },
        { name: "olive oil", quantity: 10, unit: "ML" },
        { name: "dill", quantity: 5, unit: "G" },
      ],
      steps: [
        "Heat the oven to 200 °C.",
        "Cut the potatoes into wedges, toss with the oil and salt and bake for 15 minutes.",
        "Add the salmon to the tray, season and bake for 12 more minutes.",
        "Serve with lemon juice and chopped dill.",
      ],
    },
    {
      name: "Beef goulash with bread",
      category: "CZECH_CLASSIC",
      prepMinutes: 120,
      kcal: 620,
      protein: 38,
      carbs: 45,
      fat: 30,
      ingredients: [
        { name: "beef shoulder", quantity: 150, unit: "G" },
        { name: "onion", quantity: 1, unit: "PCS" },
        { name: "sweet paprika", quantity: 5, unit: "G" },
        { name: "garlic", quantity: 1, unit: "PCS" },
        { name: "olive oil", quantity: 10, unit: "ML" },
        { name: "bread", quantity: 80, unit: "G" },
      ],
      steps: [
        "Fry the chopped onion in the oil until golden.",
        "Add the cubed beef and brown it on all sides.",
        "Stir in the paprika, add water to cover and simmer for 90 minutes.",
        "Add crushed garlic, season and serve with bread.",
      ],
    },
    {
      name: "Homemade chicken wrap",
      category: "FAKEAWAY",
      prepMinutes: 20,
      kcal: 540,
      protein: 42,
      carbs: 50,
      fat: 16,
      ingredients: [
        { name: "tortilla", quantity: 2, unit: "PCS" },
        { name: "chicken breast", quantity: 120, unit: "G" },
        { name: "lettuce", quantity: 40, unit: "G" },
        { name: "tomato", quantity: 1, unit: "PCS" },
        { name: "greek yogurt", quantity: 50, unit: "G" },
        { name: "garlic", quantity: 0.5, unit: "PCS" },
      ],
      steps: [
        "Season the chicken and fry it for 6 to 8 minutes, then slice.",
        "Mix the yogurt with crushed garlic and a pinch of salt.",
        "Warm the tortillas, fill with lettuce, sliced tomato, chicken and the sauce.",
        "Roll up tightly and cut in half.",
      ],
    },
  ],
};

export async function mockGeneratePlan(
  input: GeneratePlanInput,
): Promise<GeneratedPlan> {
  await sleep(DELAY_MS);
  const { mealTypes, servings } = input.preferences;

  const meals: GeneratedPlanMeal[] = input.dates.flatMap((date, dayIndex) =>
    mealTypes.map((mealType) => {
      const samples = SAMPLES[mealType];
      const sample = samples[dayIndex % samples.length];
      return { ...scale(sample, servings), date, mealType };
    }),
  );
  return { meals };
}

export async function mockSuggestMeal(
  input: SuggestMealInput,
): Promise<GeneratedMeal> {
  await sleep(DELAY_MS);
  const taken = new Set([input.currentMealName, ...input.otherMealNames]);
  const samples = SAMPLES[input.slot.mealType];
  const sample =
    samples.find((meal) => !taken.has(meal.name)) ??
    samples.find((meal) => meal.name !== input.currentMealName) ??
    samples[0];
  return scale(sample, input.preferences.servings);
}

export async function mockCompleteMealByName(
  input: CompleteMealByNameInput,
): Promise<GeneratedMeal> {
  await sleep(DELAY_MS);
  const sample = SAMPLES[input.slot.mealType][0];
  return { ...scale(sample, input.preferences.servings), name: input.mealName };
}

function scale(meal: GeneratedMeal, servings: number): GeneratedMeal {
  return {
    ...meal,
    ingredients: meal.ingredients.map((ingredient) => ({
      ...ingredient,
      quantity:
        ingredient.unit === "PCS"
          ? Math.round(ingredient.quantity * servings * 2) / 2
          : Math.round(ingredient.quantity * servings),
    })),
  };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
