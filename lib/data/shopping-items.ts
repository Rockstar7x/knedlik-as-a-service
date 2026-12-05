import "server-only";
import { normalizeIngredientName } from "@/lib/ai";
import { requireUser } from "@/lib/auth/dal";
import { type ShoppingItem } from "@/lib/meals";
import { mergeIngredients } from "@/lib/shopping-list";
import { createClient } from "@/lib/supabase/server";
import { isId } from "@/lib/validation/ids";

/**
 * Shopping list of a plan, sorted by name. Null if the plan does not exist or
 * is not the signed-in user's; an empty array if the plan has no items.
 */
export async function getMyShoppingList(
  planId: string,
): Promise<ShoppingItem[] | null> {
  const user = await requireUser(`/plans/${planId}/shopping-list`);
  if (!isId(planId)) return null;

  // Queried through the plan, so a missing plan (null) can be told apart from
  // an empty list.
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("meal_plans")
    .select("shopping_items(id, name, total_quantity, unit, checked)")
    .eq("id", planId)
    .eq("user_id", user.id)
    .order("name", { referencedTable: "shopping_items" })
    .maybeSingle();
  if (error) throw new Error(`Failed to load shopping list: ${error.message}`);
  if (!data) return null;

  return data.shopping_items.map((item) => ({
    id: item.id,
    name: item.name,
    quantity: item.total_quantity,
    unit: item.unit,
    checked: item.checked,
  }));
}

/**
 * Saves the "have it / bought" state of one item of the signed-in user's plan.
 *
 * Returns false if the item does not exist, does not belong to the plan, or
 * the plan is not the user's.
 */
export async function setMyShoppingItemChecked(
  planId: string,
  itemId: string,
  checked: boolean,
): Promise<boolean> {
  const user = await requireUser(`/plans/${planId}/shopping-list`);
  if (!isId(planId) || !isId(itemId)) return false;

  const supabase = await createClient();
  const { data: owned, error: ownedError } = await supabase
    .from("shopping_items")
    .select("id, meal_plans!inner(user_id)")
    .eq("id", itemId)
    .eq("plan_id", planId)
    .eq("meal_plans.user_id", user.id)
    .maybeSingle();
  if (ownedError) {
    throw new Error(`Failed to load shopping item: ${ownedError.message}`);
  }
  if (!owned) return false;

  const { error } = await supabase
    .from("shopping_items")
    .update({ checked })
    .eq("id", itemId)
    .eq("plan_id", planId);
  if (error) throw new Error(`Failed to save shopping item: ${error.message}`);

  return true;
}

const QUANTITY_TOLERANCE = 0.001;

export async function syncShoppingList(planId: string): Promise<void> {
  const user = await requireUser(`/plans/${planId}/shopping-list`);
  if (!isId(planId)) throw new Error("Meal plan not found.");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("meal_plans")
    .select(
      "meals(meal_ingredients(name, quantity, unit)), shopping_items(id, name, total_quantity, unit, checked)",
    )
    .eq("id", planId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw new Error(`Failed to load shopping list: ${error.message}`);
  if (!data) throw new Error("Meal plan not found.");

  const existingByKey = new Map(
    data.shopping_items.map((item) => [
      `${normalizeIngredientName(item.name)}|${item.unit}`,
      item,
    ]),
  );

  const rows = mergeIngredients(
    data.meals.map((meal) => ({ ingredients: meal.meal_ingredients })),
  ).map((item) => {
    const existing = existingByKey.get(`${item.name}|${item.unit}`);
    const unchanged =
      existing !== undefined &&
      Math.abs(existing.total_quantity - item.quantity) < QUANTITY_TOLERANCE;
    return {
      plan_id: planId,
      name: item.name,
      unit: item.unit,
      total_quantity: item.quantity,
      checked: unchanged ? existing.checked : false,
    };
  });

  const keptKeys = new Set(rows.map((row) => `${row.name}|${row.unit}`));
  const removedIds = data.shopping_items
    .filter((item) => !keptKeys.has(`${item.name}|${item.unit}`))
    .map((item) => item.id);

  if (removedIds.length > 0) {
    const { error: deleteError } = await supabase
      .from("shopping_items")
      .delete()
      .in("id", removedIds);
    if (deleteError) {
      throw new Error(
        `Failed to remove shopping items: ${deleteError.message}`,
      );
    }
  }

  if (rows.length > 0) {
    const { error: upsertError } = await supabase
      .from("shopping_items")
      .upsert(rows, { onConflict: "plan_id,name,unit" });
    if (upsertError) {
      throw new Error(`Failed to update shopping list: ${upsertError.message}`);
    }
  }
}
