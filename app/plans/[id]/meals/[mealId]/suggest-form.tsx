import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { FormTextarea } from '@/components/form-textarea';
import { unwrap } from '@/lib/action-result';
import {
	MAX_REPLACEMENT_NOTE_LENGTH,
	type SuggestMealInput,
	type SuggestMealValues,
	suggestMealSchema
} from '@/lib/validation/meal-replacement';

import { suggestReplacementAction } from './actions';
import { SubmitRow } from './submit-row';

type SuggestFormProps = {
	planId: string;
	mealId: string;
};

const useSuggestReplacementMutation = () =>
	useMutation({
		mutationFn: async (input: SuggestMealInput) =>
			unwrap(await suggestReplacementAction(input))
	});

export function SuggestForm({ planId, mealId }: SuggestFormProps) {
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
