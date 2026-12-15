'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Loader2Icon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { ChoiceGroup } from '@/components/choice-group';
import { FormField } from '@/components/form-field';
import { FormSection } from '@/components/form-section';
import { FormTextarea } from '@/components/form-textarea';
import { Button } from '@/components/ui/button';
import { unwrap } from '@/lib/action-result';
import {
	APPLIANCE_LABELS,
	CATEGORY_LABELS,
	MEAL_TYPE_LABELS
} from '@/lib/labels';
import {
	MAX_NOTE_LENGTH,
	type NewPlanInput,
	newPlanSchema,
	type NewPlanValues
} from '@/lib/validation/plan';
import { MAX_CATEGORIES, MAX_SERVINGS } from '@/lib/validation/preferences';

import { generatePlanAction } from './actions';

type NewPlanDefaults = Pick<
	NewPlanValues,
	'mealTypes' | 'categories' | 'appliances' | 'servings'
>;

const useGeneratePlanMutation = () =>
	useMutation({
		mutationFn: async (values: NewPlanInput) =>
			unwrap(await generatePlanAction({ ...values, note: values.note ?? '' }))
	});

export function NewPlanForm({
	week,
	defaults
}: {
	week: string;
	defaults: NewPlanDefaults;
}) {
	const router = useRouter();
	const form = useForm<NewPlanValues, unknown, NewPlanInput>({
		resolver: zodResolver(newPlanSchema),
		defaultValues: { ...defaults, week, note: '' }
	});
	const mutation = useGeneratePlanMutation();
	const pending = mutation.isPending || mutation.isSuccess;

	const onSubmit = (values: NewPlanInput) =>
		mutation.mutate(values, {
			onSuccess: ({ planId }) => {
				toast.success('Your meal plan is ready.');
				router.push(`/plans/${planId}`);
			},
			onError: error => toast.error(error.message)
		});

	return (
		<FormProvider {...form}>
			<form
				noValidate
				className="grid gap-6"
				onSubmit={form.handleSubmit(onSubmit)}
			>
				<FormSection
					title="Plan settings"
					description="Prefilled from your profile. Changes apply only to this plan."
				>
					<ChoiceGroup
						name="mealTypes"
						legend="Meals of the day"
						hint="At least one."
						options={MEAL_TYPE_LABELS}
					/>

					<ChoiceGroup
						name="categories"
						legend="Preferred categories"
						hint={`Optional, at most ${MAX_CATEGORIES}.`}
						options={CATEGORY_LABELS}
					/>

					<ChoiceGroup
						name="appliances"
						legend="Available appliances"
						hint="At least one."
						options={APPLIANCE_LABELS}
					/>

					<FormField
						name="servings"
						label="Number of servings"
						type="number"
						inputMode="numeric"
						min={1}
						max={MAX_SERVINGS}
						className="w-24"
					/>
				</FormSection>

				<FormSection
					title="This week"
					description="Optional. Anything the plan should take into account just this once."
				>
					<FormTextarea
						name="note"
						label="Note for this week"
						placeholder="e.g. use up the zucchini, no fish this week"
						maxLength={MAX_NOTE_LENGTH}
					/>
				</FormSection>

				<div className="flex flex-wrap items-center gap-4">
					<Button
						type="submit"
						size="lg"
						className="justify-self-start"
						disabled={pending}
					>
						{pending && <Loader2Icon className="animate-spin" />}
						{pending ? 'Generating…' : 'Generate plan'}
					</Button>
					{pending && (
						<output className="block text-sm text-muted-foreground">
							This can take up to a minute. Please keep this page open.
						</output>
					)}
				</div>
			</form>
		</FormProvider>
	);
}
