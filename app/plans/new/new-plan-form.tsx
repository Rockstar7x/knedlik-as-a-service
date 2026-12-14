'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2Icon } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { ChoiceGroup } from '@/components/choice-group';
import { FormField } from '@/components/form-field';
import { FormSection } from '@/components/form-section';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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

import { generatePlan } from './actions';

type NewPlanDefaults = Pick<
	NewPlanValues,
	'mealTypes' | 'categories' | 'appliances' | 'servings'
>;

export function NewPlanForm({
	week,
	defaults
}: {
	week: string;
	defaults: NewPlanDefaults;
}) {
	const form = useForm<NewPlanValues, unknown, NewPlanInput>({
		resolver: zodResolver(newPlanSchema),
		defaultValues: { ...defaults, week, note: '' }
	});
	const { errors, isSubmitting } = form.formState;

	const onSubmit = async (values: NewPlanInput) => {
		const result = await generatePlan({ ...values, note: values.note ?? '' });
		if (result.formError) {
			form.setError('root', { message: result.formError });
		}
	};

	return (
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
					legend="Meals of the day"
					hint="At least one."
					options={MEAL_TYPE_LABELS}
					errors={
						errors.mealTypes?.message ? [errors.mealTypes.message] : undefined
					}
					{...form.register('mealTypes')}
				/>

				<ChoiceGroup
					legend="Preferred categories"
					hint={`Optional, at most ${MAX_CATEGORIES}.`}
					options={CATEGORY_LABELS}
					errors={
						errors.categories?.message ? [errors.categories.message] : undefined
					}
					{...form.register('categories')}
				/>

				<ChoiceGroup
					legend="Available appliances"
					hint="At least one."
					options={APPLIANCE_LABELS}
					errors={
						errors.appliances?.message ? [errors.appliances.message] : undefined
					}
					{...form.register('appliances')}
				/>

				<FormField
					label="Number of servings"
					type="number"
					inputMode="numeric"
					min={1}
					max={MAX_SERVINGS}
					className="w-24"
					errors={
						errors.servings?.message ? [errors.servings.message] : undefined
					}
					{...form.register('servings')}
				/>
			</FormSection>

			<FormSection
				title="This week"
				description="Optional. Anything the plan should take into account just this once."
			>
				<div className="grid gap-2">
					<Label htmlFor="note">Note for this week</Label>
					<Textarea
						id="note"
						placeholder="e.g. use up the zucchini, no fish this week"
						maxLength={MAX_NOTE_LENGTH}
						{...form.register('note')}
					/>
				</div>
			</FormSection>

			<div className="flex flex-wrap items-center gap-4">
				<Button
					type="submit"
					size="lg"
					className="justify-self-start"
					disabled={isSubmitting}
				>
					{isSubmitting && <Loader2Icon className="animate-spin" />}
					{isSubmitting ? 'Generating…' : 'Generate plan'}
				</Button>
				{isSubmitting && (
					<output className="block text-sm text-muted-foreground">
						This can take up to a minute. Please keep this page open.
					</output>
				)}
				{errors.root?.message && !isSubmitting && (
					<p role="alert" className="text-sm text-destructive">
						{errors.root.message}
					</p>
				)}
			</div>
		</form>
	);
}
