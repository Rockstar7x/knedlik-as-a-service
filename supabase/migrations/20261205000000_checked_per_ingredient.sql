-- =============================================================================
-- Shopping list checks per ingredient of a meal.
--
-- The shopping list can now be shown for the whole plan, one day or one meal.
-- Each of them is the ingredients of some meals merged by name and unit, so
-- the checked flag moves to public.meal_ingredients and the merged list is
-- computed when it is shown (lib/shopping-list.ts):
--
--   - checking an item checks every ingredient merged into it
--   - an item is checked when all its ingredients are, partly checked when
--     some are
--
-- public.shopping_items only stored the merged list, so it is dropped. Its
-- RLS policy and grants go with it; meal_ingredients already has its own.
-- =============================================================================

alter table public.meal_ingredients
  add column checked boolean not null default false;

-- Carry over existing checks. Shopping item names were normalized when saved
-- (normalizeIngredientName in lib/ai/schema.ts), so the ingredient name is
-- normalized the same way before comparing.
update public.meal_ingredients mi
set checked = true
from public.meals m, public.shopping_items si
where mi.meal_id = m.id
  and si.plan_id = m.plan_id
  and si.checked
  and si.unit = mi.unit
  and si.name = lower(regexp_replace(trim(mi.name), '\s+', ' ', 'g'));

drop table public.shopping_items;
