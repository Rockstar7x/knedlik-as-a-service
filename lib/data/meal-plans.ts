import "server-only";
import { cache } from "react";
import { requireUser } from "@/lib/auth/dal";
import { MEAL_COLUMNS, toMeal } from "@/lib/data/meals";
import { type Meal } from "@/lib/meals";
import { createClient } from "@/lib/supabase/server";
import { isId } from "@/lib/validation/ids";
import { type GeneratedPlan, normalizeIngredientName } from "@/lib/ai";
import { type PreferencesInput } from "@/lib/validation/preferences";
import { mergeIngredients } from "@/lib/shopping-list";

export type MealPlanSummaryDTO = {
  id: string;
  weekStart: string;
  note: string | null;
  mealCount: number;
};

export type MealPlanDTO = {
  id: string;
  weekStart: string;
  meals: Meal[];
};

export class PlanExistsError extends Error {}

/**
 * Meal plans of the signed-in user, newest first.
 *
 * The explicit user_id filter and RLS both limit this to the user's own rows:
 * if one of them is ever wrong, the other still protects the data.
 */
export async function getMyMealPlans(
  returnTo = "/plans",
): Promise<MealPlanSummaryDTO[]> {
  const user = await requireUser(returnTo);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("meal_plans")
    .select("id, week_start, note, meals(count)")
    .eq("user_id", user.id)
    .order("week_start", { ascending: false });
  if (error) throw new Error(`Failed to load meal plans: ${error.message}`);

  return data.map((plan) => ({
    id: plan.id,
    weekStart: plan.week_start,
    note: plan.note,
    mealCount: plan.meals[0]?.count ?? 0,
  }));
}

/**
 * A meal plan with its meals, or null if it does not exist or is not the
 * signed-in user's.
 *
 * cache(): generateMetadata and the page share one query per request.
 */
export const getMyMealPlan = cache(
  async (planId: string): Promise<MealPlanDTO | null> => {
    const user = await requireUser(`/plans/${planId}`);
    if (!isId(planId)) return null;

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("meal_plans")
      .select(`id, week_start, servings, meals(${MEAL_COLUMNS})`)
      .eq("id", planId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) throw new Error(`Failed to load meal plan: ${error.message}`);
    if (!data) return null;

    return {
      id: data.id,
      weekStart: data.week_start,
      meals: data.meals.map((meal) => toMeal(meal, data.servings)),
    };
  },
);

/**
 * Deletes a meal plan of the signed-in user. Its meals, ingredients, steps and
 * shopping items go with it (on delete cascade).
 *
 * Returns false if the plan does not exist or is not the user's.
 */
export async function deleteMyMealPlan(planId: string): Promise<boolean> {
  const user = await requireUser(`/plans/${planId}`);
  if (!isId(planId)) return false;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("meal_plans")
    .delete()
    .eq("id", planId)
    .eq("user_id", user.id)
    .select("id");
  if (error) throw new Error(`Failed to delete meal plan: ${error.message}`);

  return data.length > 0;
}

export async function createMealPlan(planData: {
  weekStart: string;
  note: string | null;
  preferences: PreferencesInput;
  plan: GeneratedPlan;
}) {
  const user = await requireUser("/plans");
  const supabase = await createClient();
  const { weekStart, note, preferences, plan } = planData;

  const { data: planRow, error: planError } = await supabase
    .from("meal_plans")
    .insert({
      user_id: user.id,
      week_start: weekStart,
      note,
      meal_types: preferences.mealTypes,
      categories: preferences.categories,
      appliances: preferences.appliances,
      servings: preferences.servings,
      diet: preferences.diet,
      allergens: preferences.allergens,
      disliked_ingredients: preferences.dislikedIngredients,
      max_prep_minutes: preferences.maxPrepMinutes,
      daily_kcal_target: preferences.dailyKcalTarget,
      cooking_skill: preferences.cookingSkill,
      weekly_budget_czk: preferences.weeklyBudgetCzk,
    })
    .select("id")
    .single();

  if (planError?.code === "23505") throw new PlanExistsError();
  if (planError)
    throw new Error(`Failed to create meal plan: ${planError.message}`);

  const planId = planRow.id;

  try {
    const { data: mealRows, error: mealsError } = await supabase
      .from("meals")
      .insert(
        plan.meals.map((meal) => ({
          plan_id: planId,
          date: meal.date,
          meal_type: meal.mealType,
          name: meal.name,
          category: meal.category,
          prep_minutes: meal.prepMinutes,
          kcal: meal.kcal,
          protein_g: meal.protein,
          carbs_g: meal.carbs,
          fat_g: meal.fat,
        })),
      )
      .select("id, date, meal_type");

    if (mealsError)
      throw new Error(`Failed to save meals: ${mealsError.message}`);

    function findMealId(date: string, mealType: string): string {
      const meal = mealRows!.find(
        (m) => m.date === date && m.meal_type === mealType,
      );
      if (!meal)
        throw new Error(`Meal not found for date ${date} and type ${mealType}`);
      return meal.id;
    }

    const steps = plan.meals.flatMap((meal) =>
      meal.steps.map((text, index) => ({
        meal_id: findMealId(meal.date, meal.mealType),
        position: index + 1,
        text,
      })),
    );

    const ingredients = plan.meals.flatMap((meal) =>
      meal.ingredients.map((ingredient) => ({
        meal_id: findMealId(meal.date, meal.mealType),
        name: normalizeIngredientName(ingredient.name),
        quantity: ingredient.quantity,
        unit: ingredient.unit,
      })),
    );

    const { error: ingredientsError } = await supabase
      .from("meal_ingredients")
      .insert(ingredients);

    if (ingredientsError)
      throw new Error(
        `Failed to save ingredients: ${ingredientsError.message}`,
      );

    const { error: stepsError } = await supabase
      .from("meal_steps")
      .insert(steps);
    if (stepsError)
      throw new Error(`Failed to save steps: ${stepsError.message}`);

    const shoppingItems = mergeIngredients(plan.meals).map((ingredient) => ({
      plan_id: planId,
      name: ingredient.name,
      total_quantity: ingredient.quantity,
      unit: ingredient.unit,
    }));

    const { error: shoppingError } = await supabase
      .from("shopping_items")
      .insert(shoppingItems);
    if (shoppingError)
      throw new Error(`Failed to save shopping list: ${shoppingError.message}`);
  } catch (error) {
    await supabase.from("meal_plans").delete().eq("id", planId);
    throw error;
  }

  return planId;
}
