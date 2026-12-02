import { z } from "zod";
import { preferencesSchema } from "./preferences";

export const MAX_NOTE_LENGTH = 500;

export const newPlanSchema = preferencesSchema
  .pick({
    mealTypes: true,
    categories: true,
    appliances: true,
    servings: true,
  })
  .extend({
    week: z.iso.date({ error: "Enter a valid week." }),
    note: z
      .string()
      .trim()
      .max(
        MAX_NOTE_LENGTH,
        `Note must be at most ${MAX_NOTE_LENGTH} characters.`,
      )
      .transform((value) => value || null),
  });

export type NewPlanInput = z.infer<typeof newPlanSchema>;

export function newPlanFromFormData(formData: FormData) {
  return {
    mealTypes: formData.getAll("mealTypes"),
    categories: formData.getAll("categories"),
    appliances: formData.getAll("appliances"),
    servings: formData.get("servings"),
    week: formData.get("week"),
    note: formData.get("note") ?? "",
  };
}
