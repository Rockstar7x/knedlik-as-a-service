'use client';

import { startTransition, useOptimistic } from 'react';
import { toast } from 'sonner';

import { toggleShoppingItemAction } from '@/app/plans/[id]/shopping-list/actions';
import { ShoppingListItem } from '@/components/shopping-list-item';
import { type ShoppingItem } from '@/lib/meals';
import { type ShoppingListSection } from '@/lib/shopping-list';

type ShoppingListProps = {
	planId: string;
	/** One section without a title for an alphabetical list. */
	sections: ShoppingListSection[];
	/** Shown when there are no items. */
	emptyMessage?: string;
};

type CheckedChange = { ingredientIds: string[]; checked: boolean };

export function ShoppingList({
	planId,
	sections,
	emptyMessage = 'Your shopping list is empty.'
}: ShoppingListProps) {
	// The checkbox flips at once; if saving fails, React drops the optimistic
	// value when the transition ends and the saved state shows again.
	// Items are matched by their ingredients: the same ingredient name can be
	// in several sections, each covering different meals.
	const [optimisticSections, setItemChecked] = useOptimistic(
		sections,
		(current: ShoppingListSection[], change: CheckedChange) => {
			const changed = new Set(change.ingredientIds);
			return current.map(section => ({
				...section,
				items: section.items.map(item =>
					item.ingredientIds.every(id => changed.has(id))
						? { ...item, checked: change.checked, partlyChecked: false }
						: item
				)
			}));
		}
	);
	function toggleItem(item: ShoppingItem, checked: boolean) {
		startTransition(async () => {
			setItemChecked({ ingredientIds: item.ingredientIds, checked });
			const result = await toggleShoppingItemAction({
				planId,
				ingredientIds: item.ingredientIds,
				checked
			});
			if (result.error) toast.error(result.error);
		});
	}

	const items = optimisticSections.flatMap(section => section.items);
	if (items.length === 0) {
		return <p className="text-sm text-muted-foreground">{emptyMessage}</p>;
	}

	const checkedCount = items.filter(item => item.checked).length;

	return (
		<div className="grid gap-2">
			<p className="text-sm text-muted-foreground">
				{checkedCount} of {items.length} items bought
			</p>
			<div className="grid gap-6">
				{optimisticSections.map(section => (
					<section key={section.key} className="grid gap-1">
						{section.title && (
							<h2 className="border-b pb-2 text-sm font-semibold">
								{section.title}
							</h2>
						)}
						<ul className="divide-y">
							{section.items.map(item => (
								<li key={item.id}>
									<ShoppingListItem
										name={item.name}
										quantity={item.quantity}
										unit={item.unit}
										checked={item.checked}
										partlyChecked={item.partlyChecked}
										onCheckedChange={checked => toggleItem(item, checked)}
									/>
								</li>
							))}
						</ul>
					</section>
				))}
			</div>
		</div>
	);
}
