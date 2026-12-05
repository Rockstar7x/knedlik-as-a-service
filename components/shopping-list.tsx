"use client";

import { useState } from "react";
import { ShoppingListItem } from "@/components/shopping-list-item";
import { type ShoppingItem } from "@/lib/meals";

type ShoppingListProps = {
  items: ShoppingItem[];
  /**
   * Saves one checkbox and resolves to an error message, or null on success.
   * Without it, the checked state lives only in the browser.
   */
  saveChecked?: (itemId: string, checked: boolean) => Promise<string | null>;
};

export function ShoppingList({ items, saveChecked }: ShoppingListProps) {
  const [checkedIds, setCheckedIds] = useState<string[]>(
    items.filter((item) => item.checked).map((item) => item.id),
  );
  const [error, setError] = useState<string | null>(null);

  function setChecked(id: string, checked: boolean) {
    setCheckedIds((ids) =>
      checked ? [...ids, id] : ids.filter((checkedId) => checkedId !== id),
    );
  }

  async function toggleItem(id: string, checked: boolean) {
    // Flip at once, save in the background and flip back if saving fails.
    setChecked(id, checked);
    if (!saveChecked) return;

    setError(null);
    const saveError = await saveChecked(id, checked);
    if (saveError) {
      setChecked(id, !checked);
      setError(saveError);
    }
  }

  if (items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Your shopping list is empty.
      </p>
    );
  }

  return (
    <div className="grid gap-2">
      <p className="text-sm text-muted-foreground">
        {checkedIds.length} of {items.length} items bought
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <ul className="divide-y">
        {items.map((item) => (
          <li key={item.id}>
            <ShoppingListItem
              name={item.name}
              quantity={item.quantity}
              unit={item.unit}
              checked={checkedIds.includes(item.id)}
              onCheckedChange={(checked) => toggleItem(item.id, checked)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
