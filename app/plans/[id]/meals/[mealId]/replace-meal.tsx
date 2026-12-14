'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Loader2Icon } from 'lucide-react';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { FormField } from '@/components/form-field';
import { FormSection } from '@/components/form-section';
import { FormTextarea } from '@/components/form-textarea';
import { Button } from '@/components/ui/button';
import { unwrap } from '@/lib/action-result';
import {
	type CompleteMealInput,
	type CompleteMealValues,
	completeMealSchema,
	MAX_MEAL_NAME_LENGTH,
	MAX_REPLACEMENT_NOTE_LENGTH,
	type SuggestMealInput,
	type SuggestMealValues,
	suggestMealSchema
} from '@/lib/validation/meal-replacement';

import { completeMeal, suggestReplacement } from './actions';

type ReplaceMealProps = {
	planId: string;
	mealId: string;
};

type Mode = 'suggest' | 'name';

const useSuggestReplacementMutation = () =>
	useMutation({
		mutationFn: async (input: SuggestMealInput) =>
			unwrap(await suggestReplacement(input))
	});

const useCompleteMealMutation = () =>
	useMutation({
		mutationFn: async (input: CompleteMealInput) =>
			unwrap(await completeMeal(input))
	});

function SubmitRow({ pending, label }: { pending: boolean; label: string }) {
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
		</div>
	);
}

function SuggestForm({ planId, mealId }: ReplaceMealProps) {
	const form = useForm<SuggestMealValues>({
		resolver: zodResolver(suggestMealSchema),
		defaultValues: { note: '' }
	});
	const mutation = useSuggestReplacementMutation();

	const onSubmit = (values: SuggestMealValues) =>
		mutation.mutate(
			{ planId, mealId, ...values },
			{
				onSuccess: () => {
					form.reset();
					toast.success('Meal replaced.');
				},
				onError: error => toast.error(error.message)
			}
		);

	return (
		<FormProvider {...form}>
			<form
				onSubmit={form.handleSubmit(onSubmit)}
				noValidate
				className="grid gap-4"
			>
				<FormTextarea
					name="note"
					label="What would you like to change?"
					placeholder="e.g. something without meat, faster to cook"
					maxLength={MAX_REPLACEMENT_NOTE_LENGTH}
				/>

				<SubmitRow pending={mutation.isPending} label="Suggest a replacement" />
			</form>
		</FormProvider>
	);
}

function CompleteForm({ planId, mealId }: ReplaceMealProps) {
	const form = useForm<CompleteMealValues>({
		resolver: zodResolver(completeMealSchema),
		defaultValues: { mealName: '' }
	});
	const mutation = useCompleteMealMutation();

	const onSubmit = (values: CompleteMealValues) =>
		mutation.mutate(
			{ planId, mealId, ...values },
			{
				onSuccess: () => {
					form.reset();
					toast.success('Meal replaced.');
				},
				onError: error => toast.error(error.message)
			}
		);

	return (
		<FormProvider {...form}>
			<form
				onSubmit={form.handleSubmit(onSubmit)}
				noValidate
				className="grid gap-4"
			>
				<FormField
					name="mealName"
					label="Name of the meal"
					hint="We fill in the ingredients, steps and nutrition."
					placeholder="e.g. Svíčková with dumplings"
					maxLength={MAX_MEAL_NAME_LENGTH}
				/>

				<SubmitRow pending={mutation.isPending} label="Use this meal" />
			</form>
		</FormProvider>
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
