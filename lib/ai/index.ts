import "server-only";
import { AiError } from "@/lib/ai/errors";
import {
  mockCompleteMealByName,
  mockGeneratePlan,
  mockSuggestMeal,
} from "@/lib/ai/mock";
import { callModel, shouldUseMock } from "@/lib/ai/model";
import {
  completeMealByNamePrompt,
  generatePlanPrompt,
  suggestMealPrompt,
} from "@/lib/ai/prompts";
import {
  generatedMealSchema,
  generatedPlanSchema,
  type GeneratedMeal,
  type GeneratedPlan,
} from "@/lib/ai/schema";
import { type MealType } from "@/lib/meals";
import type { PreferencesInput } from "@/lib/validation/preferences";

// =============================================================================
// AI layer: the three operations the app needs from the AI.
//
// Callers (server actions) get validated data or an AiError, never raw model
// output. The functions do not touch the database: saving is up to the caller.
//
// Without GOOGLE_GENERATIVE_AI_API_KEY in development (or with AI_MOCK=true)
// the functions return mock data from lib/ai/mock.ts, in the same shape.
// =============================================================================

export { AiError, aiErrorMessage, type AiErrorCode } from "@/lib/ai/errors";
export {
  normalizeIngredientName,
  type GeneratedIngredient,
  type GeneratedMeal,
  type GeneratedPlan,
  type GeneratedPlanMeal,
} from "@/lib/ai/schema";

export type PlanPreferences = PreferencesInput;

export type GeneratePlanInput = {
  preferences: PlanPreferences;
  dates: string[];
  note: string | null;
};

export type MealSlot = {
  date: string;
  mealType: MealType;
};

export type SuggestMealInput = {
  preferences: PlanPreferences;
  slot: MealSlot;
  currentMealName: string;
  note: string;
  otherMealNames: string[];
};

export type CompleteMealByNameInput = {
  preferences: PlanPreferences;
  slot: MealSlot;
  mealName: string;
};

export const PLAN_TIMEOUT_MS = 120_000;
export const MEAL_TIMEOUT_MS = 45_000;

export async function generateMealPlan(
  input: GeneratePlanInput,
): Promise<GeneratedPlan> {
  if (input.dates.length === 0 || input.preferences.mealTypes.length === 0) {
    throw new AiError("INVALID_OUTPUT", "There are no slots to fill.");
  }

  return retryOnInvalidOutput(async () => {
    const plan = shouldUseMock()
      ? generatedPlanSchema.parse(await mockGeneratePlan(input))
      : await callModel({
          schema: generatedPlanSchema,
          prompt: generatePlanPrompt(input),
          timeoutMs: PLAN_TIMEOUT_MS,
          maxOutputTokens: 32_000,
        });
    return sortBySlot(
      assertFillsSlots(plan, input.dates, input.preferences.mealTypes),
      input.dates,
    );
  });
}

export async function suggestMeal(
  input: SuggestMealInput,
): Promise<GeneratedMeal> {
  return retryOnInvalidOutput(async () =>
    shouldUseMock()
      ? generatedMealSchema.parse(await mockSuggestMeal(input))
      : callModel({
          schema: generatedMealSchema,
          prompt: suggestMealPrompt(input),
          timeoutMs: MEAL_TIMEOUT_MS,
          maxOutputTokens: 4_000,
        }),
  );
}

export async function completeMealByName(
  input: CompleteMealByNameInput,
): Promise<GeneratedMeal> {
  return retryOnInvalidOutput(async () =>
    shouldUseMock()
      ? generatedMealSchema.parse(await mockCompleteMealByName(input))
      : callModel({
          schema: generatedMealSchema,
          prompt: completeMealByNamePrompt(input),
          timeoutMs: MEAL_TIMEOUT_MS,
          maxOutputTokens: 4_000,
        }),
  );
}

async function retryOnInvalidOutput<T>(attempt: () => Promise<T>): Promise<T> {
  try {
    return await attempt();
  } catch (error) {
    if (error instanceof AiError && error.code === "INVALID_OUTPUT") {
      console.warn(`[ai] ${error.message} Retrying once.`);
      return attempt();
    }
    throw error;
  }
}

function assertFillsSlots(
  plan: GeneratedPlan,
  dates: string[],
  mealTypes: MealType[],
): GeneratedPlan {
  const expected = new Set(
    dates.flatMap((date) => mealTypes.map((type) => `${date}/${type}`)),
  );
  const seen = new Set<string>();
  for (const meal of plan.meals) {
    const key = `${meal.date}/${meal.mealType}`;
    if (!expected.has(key) || seen.has(key)) {
      throw new AiError(
        "INVALID_OUTPUT",
        `The AI returned a meal for an unexpected or duplicate slot: ${key}.`,
      );
    }
    seen.add(key);
  }
  if (seen.size !== expected.size) {
    throw new AiError(
      "INVALID_OUTPUT",
      `The AI filled ${seen.size} of ${expected.size} slots.`,
    );
  }
  return plan;
}

const MEAL_TYPE_ORDER: MealType[] = ["BREAKFAST", "LUNCH", "DINNER"];

function sortBySlot(plan: GeneratedPlan, dates: string[]): GeneratedPlan {
  const meals = [...plan.meals].sort(
    (a, b) =>
      dates.indexOf(a.date) - dates.indexOf(b.date) ||
      MEAL_TYPE_ORDER.indexOf(a.mealType) - MEAL_TYPE_ORDER.indexOf(b.mealType),
  );
  return { meals };
}
