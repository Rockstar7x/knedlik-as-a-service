"use server";

import { redirect, unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { AiError, aiErrorMessage, generateMealPlan } from "@/lib/ai";
import { createMealPlan, PlanExistsError } from "@/lib/data/meal-plans";
import { getMyPreferences } from "@/lib/data/preferences";
import { newPlanFromFormData, newPlanSchema } from "@/lib/validation/plan";
import { getPlanDates, isPlannableWeek } from "@/lib/week";
import { type NewPlanFormValues } from "./new-plan-form";

export type NewPlanFormState = {
  formError?: string;
  fieldErrors?: Partial<Record<string, string[]>>;
  values?: NewPlanFormValues & { note: string };
};

function asStrings(entries: FormDataEntryValue[]) {
  return entries.filter((entry): entry is string => typeof entry === "string");
}

function asString(entry: FormDataEntryValue | null) {
  return typeof entry === "string" ? entry : "";
}

export async function generatePlan(
  _prev: NewPlanFormState,
  formData: FormData,
): Promise<NewPlanFormState> {
  const raw = newPlanFromFormData(formData);
  const values = {
    mealTypes: asStrings(raw.mealTypes),
    categories: asStrings(raw.categories),
    appliances: asStrings(raw.appliances),
    servings: asString(raw.servings),
    note: asString(raw.note),
  };

  const parsed = newPlanSchema.safeParse(raw);
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const { week, note, mealTypes, categories, appliances, servings } =
    parsed.data;
  const today = new Date();

  if (!isPlannableWeek(week, today)) {
    return {
      formError: "Plans can only be created for this week and the next one.",
      values,
    };
  }

  const profilePreferences = await getMyPreferences(`/plans/new?week=${week}`);
  if (!profilePreferences) {
    redirect("/onboarding");
  }

  const preferences = {
    ...profilePreferences,
    mealTypes,
    categories,
    appliances,
    servings,
  };
  let planId: string;

  try {
    const plan = await generateMealPlan({
      preferences,
      dates: getPlanDates(week, today),
      note,
    });
    planId = await createMealPlan({ weekStart: week, note, preferences, plan });
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof AiError) {
      return { formError: aiErrorMessage(error.code), values };
    }
    if (error instanceof PlanExistsError) {
      return { formError: "A plan for this week already exists.", values };
    }
    console.error("Error generating meal plan:", error);
    return {
      formError: "Could not create the plan. Please try again.",
      values,
    };
  }

  redirect(`/plans/${planId}`);
}
