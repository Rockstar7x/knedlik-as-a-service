'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2Icon } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { FormField } from '@/components/form-field';
import { FormSection } from '@/components/form-section';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
	type CompleteMealValues,
	completeMealSchema,
	MAX_MEAL_NAME_LENGTH,
	MAX_REPLACEMENT_NOTE_LENGTH,
	type SuggestMealValues,
	suggestMealSchema
} from '@/lib/validation/meal-replacement';

import { completeMeal, suggestReplacement } from './actions';

type ReplaceMealProps = {
	planId: string;
	mealId: string;
};

type Mode = 'suggest' | 'name';

function SubmitRow({
	pending,
	label,
	formError
}: {
	pending: boolean;
	label: string;
	formError?: string;
}) {
	return (
		<div className="flex flex-wrap items-center gap-4">
			<Button type="submit" disabled={pending}>
				{pending && <Loader2Icon className="animate-spin" />}
				{pending ? 'Replacing…' : label}
			</Button>
			{pending && (
				<output className="block text-sm text-muted-foreground">
					This can take a while. Please keep this page open.
				</output>
			)}
			{formError && !pending && (
				<p role="alert" className="text-sm text-destructive">
					{formError}
				</p>
			)}
		</div>
	);
}

function SuggestForm({ planId, mealId }: ReplaceMealProps) {
	const form = useForm<SuggestMealValues>({
		resolver: zodResolver(suggestMealSchema),
		defaultValues: { note: '' }
	});
	const { errors, isSubmitting } = form.formState;
	const noteError = errors.note?.message;

	const onSubmit = async (values: SuggestMealValues) => {
		const result = await suggestReplacement({ planId, mealId, ...values });
		if (result.formError) {
			form.setError('root', { message: result.formError });
		}
	};

	return (
		<form
			onSubmit={form.handleSubmit(onSubmit)}
			noValidate
			className="grid gap-4"
		>
			<div className="grid gap-2">
				<Label htmlFor="note">What would you like to change?</Label>
				<Textarea
					id="note"
					placeholder="e.g. something without meat, faster to cook"
					maxLength={MAX_REPLACEMENT_NOTE_LENGTH}
					aria-invalid={!!noteError || undefined}
					aria-describedby={noteError ? 'note-error' : undefined}
					{...form.register('note')}
				/>
				{noteError && (
					<p id="note-error" className="text-sm text-destructive">
						{noteError}
					</p>
				)}
			</div>

			<SubmitRow
				pending={isSubmitting}
				label="Suggest a replacement"
				formError={errors.root?.message}
			/>
		</form>
	);
}

function CompleteForm({ planId, mealId }: ReplaceMealProps) {
	const form = useForm<CompleteMealValues>({
		resolver: zodResolver(completeMealSchema),
		defaultValues: { mealName: '' }
	});
	const { errors, isSubmitting } = form.formState;
	const mealNameError = errors.mealName?.message;

	const onSubmit = async (values: CompleteMealValues) => {
		const result = await completeMeal({ planId, mealId, ...values });
		if (result.formError) {
			form.setError('root', { message: result.formError });
		}
	};

	return (
		<form
			onSubmit={form.handleSubmit(onSubmit)}
			noValidate
			className="grid gap-4"
		>
			<FormField
				label="Name of the meal"
				hint="We fill in the ingredients, steps and nutrition."
				placeholder="e.g. Svíčková with dumplings"
				maxLength={MAX_MEAL_NAME_LENGTH}
				errors={mealNameError ? [mealNameError] : undefined}
				{...form.register('mealName')}
			/>

			<SubmitRow
				pending={isSubmitting}
				label="Use this meal"
				formError={errors.root?.message}
			/>
		</form>
	);
}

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
