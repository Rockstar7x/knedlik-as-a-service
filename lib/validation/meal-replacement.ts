import { z } from "zod";

export const MAX_MEAL_NAME_LENGTH = 80;
export const MAX_REPLACEMENT_NOTE_LENGTH = 300;

export const completeMealSchema = z.object({
  mealName: z
    .string()
    .trim()
    .min(1, "Enter the name of a meal.")
    .max(
      MAX_MEAL_NAME_LENGTH,
      `The name can have at most ${MAX_MEAL_NAME_LENGTH} characters.`,
    ),
});

export const suggestMealSchema = z.object({
  note: z
    .string()
    .trim()
    .min(1, "Describe what you would like to change.")
    .max(
      MAX_REPLACEMENT_NOTE_LENGTH,
      `The note can have at most ${MAX_REPLACEMENT_NOTE_LENGTH} characters.`,
    ),
});
