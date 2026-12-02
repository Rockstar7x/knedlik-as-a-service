"use server";

import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { z } from "zod";
import {
  AiError,
  aiErrorMessage,
  completeMealByName,
  type GeneratedMeal,
  suggestMeal,
} from "@/lib/ai";
import {
  getMealReplacementContext,
  type MealReplacementContext,
  replaceMeal,
} from "@/lib/data/meals";
import {
  completeMealSchema,
  suggestMealSchema,
} from "@/lib/validation/meal-replacement";
import { isPlannableWeek } from "@/lib/week";

export type CompleteMealFormState = {
  formError?: string;
  fieldErrors?: Partial<Record<string, string[]>>;
  values?: { mealName: string };
};

export type SuggestReplacementFormState = {
  formError?: string;
  fieldErrors?: Partial<Record<string, string[]>>;
  values?: { note: string };
};

function asString(entry: FormDataEntryValue | null) {
  return typeof entry === "string" ? entry : "";
}

async function replaceMealWith(
  planId: string,
  mealId: string,
  generate: (context: MealReplacementContext) => Promise<GeneratedMeal>,
): Promise<string | null> {
  const context = await getMealReplacementContext(planId, mealId);
  if (!context) {
    return "This meal could not be found.";
  }

  if (!isPlannableWeek(context.weekStart, new Date())) {
    return "Meals can only be replaced in plans for this week and the next one.";
  }

  try {
    const meal = await generate(context);
    await replaceMeal(planId, mealId, meal);
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof AiError) {
      return aiErrorMessage(error.code);
    }
    console.error("Error replacing meal:", error);
    return "Could not replace the meal. Please try again.";
  }

  return null;
}

export async function completeMeal(
  _prev: CompleteMealFormState,
  formData: FormData,
): Promise<CompleteMealFormState> {
  const planId = asString(formData.get("planId"));
  const mealId = asString(formData.get("mealId"));
  const values = { mealName: asString(formData.get("mealName")) };

  const parsed = completeMealSchema.safeParse(values);
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const formError = await replaceMealWith(planId, mealId, (context) =>
    completeMealByName({
      preferences: context.preferences,
      slot: context.slot,
      mealName: parsed.data.mealName,
    }),
  );
  if (formError) {
    return { formError, values };
  }

  revalidatePath(`/plans/${planId}`, "layout");
  redirect(`/plans/${planId}/meals/${mealId}`);
}

export async function suggestReplacement(
  _prev: SuggestReplacementFormState,
  formData: FormData,
): Promise<SuggestReplacementFormState> {
  const planId = asString(formData.get("planId"));
  const mealId = asString(formData.get("mealId"));
  const values = { note: asString(formData.get("note")) };

  const parsed = suggestMealSchema.safeParse(values);
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const formError = await replaceMealWith(planId, mealId, (context) =>
    suggestMeal({
      preferences: context.preferences,
      slot: context.slot,
      currentMealName: context.currentMealName,
      otherMealNames: context.otherMealNames,
      note: parsed.data.note,
    }),
  );
  if (formError) {
    return { formError, values };
  }

  revalidatePath(`/plans/${planId}`, "layout");
  redirect(`/plans/${planId}/meals/${mealId}`);
}
