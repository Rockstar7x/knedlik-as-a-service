import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { FormField } from '@/components/form-field';
import { unwrap } from '@/lib/action-result';
import {
	type CompleteMealInput,
	type CompleteMealValues,
	completeMealSchema,
	MAX_MEAL_NAME_LENGTH
} from '@/lib/validation/meal-replacement';

import { completeMealAction } from './actions';
import { SubmitRow } from './submit-row';

type CompleteFormProps = {
	planId: string;
	mealId: string;
};

const useCompleteMealMutation = () =>
	useMutation({
		mutationFn: async (input: CompleteMealInput) =>
			unwrap(await completeMealAction(input))
	});

export function CompleteForm({ planId, mealId }: CompleteFormProps) {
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
