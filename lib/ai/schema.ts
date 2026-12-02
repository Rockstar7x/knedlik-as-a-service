import { z } from "zod";
import { Constants } from "@/lib/supabase/database.types";

// =============================================================================
// Shape of the data the AI returns.
//
// This is the contract between the AI layer (lib/ai) and the code that saves
// plans and meals. The AI is asked for exactly these objects (structured
// output) and every response is validated with these schemas before anything
// is saved, so code that receives a GeneratedMeal can trust it.
//
// The fields map 1:1 to the database (see supabase/migrations):
//   GeneratedMeal        -> public.meals + meal_steps + meal_ingredients
//   GeneratedIngredient  -> public.meal_ingredients
//
// Rules shared with the database:
//   - kcal, protein, carbs, fat are approximate estimates for ONE serving
//   - ingredient quantity is for ALL servings of the plan
//   - units are only G, ML and PCS, so the shopping list can sum quantities
//
// The schemas contain no transforms: the AI SDK converts them to JSON Schema
// for the model, and transforms cannot be expressed there. Numbers have plain
// min/max bounds (no exclusive bounds, no huge integer limits), which every
// Gemini model accepts and which also catch nonsense values. Normalization
// (e.g. ingredient names) happens when saving, see normalizeIngredientName().
// =============================================================================

const { meal_type, category, unit } = Constants.public.Enums;

export const generatedIngredientSchema = z.object({
  name: z
    .string()
    .min(1)
    .max(60)
    .describe(
      'Generic ingredient name in English, lowercase, singular, without preparation or brand, e.g. "onion", "chicken breast", "olive oil". The same ingredient must have the same name in every meal.',
    ),
  quantity: z
    .number()
    .min(0.1)
    .max(100_000)
    .describe(
      "Amount for all servings of the meal. Whole numbers for G and ML, halves allowed for PCS.",
    ),
  unit: z
    .enum(unit)
    .describe(
      "G for solids, ML for liquids, PCS for countable items (eggs, cloves of garlic, tortillas).",
    ),
});

export const generatedMealSchema = z.object({
  name: z.string().min(1).max(80).describe("Name of the dish in English."),
  category: z
    .enum(category)
    .describe(
      "The category that fits best. Prefer the plan's categories if there are any.",
    ),
  prepMinutes: z
    .int()
    .min(1)
    .max(600)
    .describe("Total preparation and cooking time in minutes."),
  kcal: z.int().min(0).max(5000).describe("Approximate kcal for one serving."),
  protein: z
    .number()
    .min(0)
    .max(500)
    .describe("Approximate protein for one serving, in grams."),
  carbs: z
    .number()
    .min(0)
    .max(500)
    .describe("Approximate carbohydrates for one serving, in grams."),
  fat: z
    .number()
    .min(0)
    .max(500)
    .describe("Approximate fat for one serving, in grams."),
  ingredients: z.array(generatedIngredientSchema).min(1),
  steps: z
    .array(z.string().min(1))
    .min(1)
    .describe("Recipe steps in order, one action per step, without numbering."),
});

export const generatedPlanMealSchema = generatedMealSchema.extend({
  date: z.iso.date().describe("Day of the meal, YYYY-MM-DD."),
  mealType: z.enum(meal_type),
});

export const generatedPlanSchema = z.object({
  meals: z.array(generatedPlanMealSchema).min(1),
});

export type GeneratedIngredient = z.infer<typeof generatedIngredientSchema>;
export type GeneratedMeal = z.infer<typeof generatedMealSchema>;
export type GeneratedPlanMeal = z.infer<typeof generatedPlanMealSchema>;
export type GeneratedPlan = z.infer<typeof generatedPlanSchema>;

export function normalizeIngredientName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}
