import { normalizeIngredientName } from "@/lib/ai/schema";
import { type Unit } from "@/lib/meals";

type IngredientInput = { name: string; quantity: number; unit: Unit };

function getKey(ingredient: IngredientInput): string {
  const normalizedName = normalizeIngredientName(ingredient.name);
  return `${normalizedName}|${ingredient.unit}`;
}

export function mergeIngredients(
  meals: { ingredients: IngredientInput[] }[],
): IngredientInput[] {
  const ingredientsMap = new Map<string, IngredientInput>();

  meals.forEach((meal) => {
    meal.ingredients.forEach((ingredient) => {
      const key = getKey(ingredient);
      if (ingredientsMap.has(key)) {
        const existing = ingredientsMap.get(key)!;
        existing.quantity += ingredient.quantity;
      } else {
        ingredientsMap.set(key, {
          ...ingredient,
          name: normalizeIngredientName(ingredient.name),
        });
      }
    });
  });

  return [...ingredientsMap.values()];
}
