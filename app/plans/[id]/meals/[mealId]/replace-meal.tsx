'use client';

import { useState } from 'react';

import { FormSection } from '@/components/form-section';
import { Button } from '@/components/ui/button';

import { CompleteForm } from './complete-form';
import { SuggestForm } from './suggest-form';

type ReplaceMealProps = {
	planId: string;
	mealId: string;
};

type Mode = 'suggest' | 'name';

export function ReplaceMeal({ planId, mealId }: ReplaceMealProps) {
	const [mode, setMode] = useState<Mode>('suggest');

	return (
		<FormSection
			title="Replace this meal"
			description="The recipe and the shopping list are updated. New and changed shopping items become unchecked."
		>
			<div className="flex flex-wrap gap-2">
				<Button
					type="button"
					variant={mode === 'suggest' ? 'default' : 'outline'}
					aria-pressed={mode === 'suggest'}
					onClick={() => setMode('suggest')}
				>
					Suggest something else
				</Button>
				<Button
					type="button"
					variant={mode === 'name' ? 'default' : 'outline'}
					aria-pressed={mode === 'name'}
					onClick={() => setMode('name')}
				>
					I know what I want
				</Button>
			</div>

			{mode === 'suggest' ? (
				<SuggestForm planId={planId} mealId={mealId} />
			) : (
				<CompleteForm planId={planId} mealId={mealId} />
			)}
		</FormSection>
	);
}
