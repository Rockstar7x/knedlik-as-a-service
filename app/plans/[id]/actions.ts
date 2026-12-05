"use server";

import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { deleteMyMealPlan } from "@/lib/data/meal-plans";

export type DeletePlanState = { formError?: string };

export async function deletePlan(
  _prev: DeletePlanState,
  formData: FormData,
): Promise<DeletePlanState> {
  const planId = formData.get("planId");
  if (typeof planId !== "string") {
    return { formError: "This meal plan could not be found." };
  }

  let deleted: boolean;
  try {
    deleted = await deleteMyMealPlan(planId);
  } catch (error) {
    unstable_rethrow(error);
    console.error("Error deleting meal plan:", error);
    return { formError: "Could not delete the meal plan. Please try again." };
  }
  if (!deleted) {
    return { formError: "This meal plan could not be found." };
  }

  revalidatePath("/plans", "layout");
  redirect("/plans");
}
