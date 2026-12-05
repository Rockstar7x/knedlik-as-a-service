"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { setMyShoppingItemChecked } from "@/lib/data/shopping-items";

/** Saves one checkbox. Returns an error message, or null on success. */
export async function setItemChecked(
  planId: string,
  itemId: string,
  checked: boolean,
): Promise<string | null> {
  // Arguments come from the client as-is, so check the one the data layer
  // does not (ids are checked there).
  if (typeof checked !== "boolean") return "Invalid request.";

  try {
    const saved = await setMyShoppingItemChecked(planId, itemId, checked);
    if (!saved) return "This item could not be found.";
  } catch (error) {
    unstable_rethrow(error);
    console.error("Error saving shopping item:", error);
    return "Could not save the change. Please try again.";
  }

  revalidatePath(`/plans/${planId}/shopping-list`);
  return null;
}
