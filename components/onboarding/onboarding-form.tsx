'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { savePreferencesAction } from '@/app/onboarding/actions';
import { ChoiceGroup } from '@/components/choice-group';
import { FormField } from '@/components/form-field';
import { FormSection } from '@/components/form-section';
import { toFormValues } from '@/components/onboarding/form-values';
import { Button } from '@/components/ui/button';
import { unwrap } from '@/lib/action-result';
import {
	ALLERGEN_LABELS,
	APPLIANCE_LABELS,
	CATEGORY_LABELS,
	COOKING_SKILL_LABELS,
	DIET_LABELS,
	MEAL_TYPE_LABELS
} from '@/lib/labels';
import {
	MAX_CATEGORIES,
	MAX_DISLIKED_INGREDIENTS,
	MAX_SERVINGS,
	type PreferencesFormMode,
	type PreferencesInput,
	preferencesSchema,
	type PreferencesValues
} from '@/lib/validation/preferences';

const useSavePreferencesMutation = () =>
	useMutation({
		mutationFn: async (values: PreferencesInput) =>
			unwrap(await savePreferencesAction(values))
	});

export function OnboardingForm({
	defaults,
	mode
}: {
	defaults: PreferencesValues;
	mode: PreferencesFormMode;
}) {
	const router = useRouter();
	const methods = useForm<PreferencesValues, unknown, PreferencesInput>({
		resolver: zodResolver(preferencesSchema),
		defaultValues: defaults
	});
	const mutation = useSavePreferencesMutation();
	const pending =
		mutation.isPending || (mode !== 'profile' && mutation.isSuccess);

	const onSubmit = (values: PreferencesInput) =>
		mutation.mutate(values, {
			onSuccess: () => {
				if (mode !== 'profile') {
					router.push('/plans');
					return;
				}
				methods.reset(toFormValues(values));
				toast.success('Preferences saved.');
			},
			onError: error => toast.error(error.message)
		});

	const isEditing = mode !== 'onboarding';
	const Heading = mode === 'profile' ? 'h2' : 'h1';
	return (
		<>
			<div className="grid gap-1">
				<Heading
					className={
						mode === 'profile'
							? 'text-xl font-semibold'
							: 'text-2xl font-semibold'
					}
				>
					{isEditing ? 'Your preferences' : "Let's set up your meal plans"}
				</Heading>
				<p className="text-sm text-muted-foreground">
					{isEditing
						? 'Changes apply to the next meal plan you generate. Existing plans stay as they are.'
						: 'Tell us what you eat and how you cook. You can change this later.'}
				</p>
			</div>

			<FormProvider {...methods}>
				<form
					onSubmit={methods.handleSubmit(onSubmit)}
					noValidate
					className="grid gap-6"
				>
					<FormSection
						title="What you eat"
						description="Diet, allergies and what you'd rather skip."
					>
						<ChoiceGroup
							name="diet"
							type="radio"
							legend="Diet"
							options={DIET_LABELS}
						/>
						<ChoiceGroup
							name="allergens"
							legend="Allergies and intolerances"
							hint="We will never plan a meal containing these."
							options={ALLERGEN_LABELS}
						/>
						<FormField
							name="dislikedIngredients"
							label="Ingredients you don't like"
							hint={`Optional. Separate with commas, at most ${MAX_DISLIKED_INGREDIENTS}.`}
							placeholder="e.g. mushrooms, coriander"
						/>
						<ChoiceGroup
							name="categories"
							legend="Preferred categories"
							hint={`Optional, at most ${MAX_CATEGORIES}.`}
							options={CATEGORY_LABELS}
						/>
						<FormField
							name="dailyKcalTarget"
							label="Daily calorie target (kcal)"
							hint="Optional. Leave empty if you don't count calories."
							type="number"
							inputMode="numeric"
							min={800}
							max={6000}
							className="w-32"
						/>
					</FormSection>

					<FormSection
						title="Your plan"
						description="Which meals to plan, for how many people and how much to spend."
					>
						<ChoiceGroup
							name="mealTypes"
							legend="Meals of the day"
							hint="Which meals should we plan? At least one."
							options={MEAL_TYPE_LABELS}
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
						<FormField
							name="weeklyBudgetCzk"
							label="Weekly budget (CZK)"
							hint="Optional. Leave empty for no limit."
							type="number"
							inputMode="numeric"
							min={100}
							className="w-32"
						/>
					</FormSection>

					<FormSection
						title="How you cook"
						description="So the recipes match your kitchen and your time."
					>
						<ChoiceGroup
							name="cookingSkill"
							type="radio"
							legend="Cooking skill"
							options={COOKING_SKILL_LABELS}
						/>
						<ChoiceGroup
							name="appliances"
							legend="Available appliances"
							hint="What can you cook with? At least one."
							options={APPLIANCE_LABELS}
						/>
						<FormField
							name="maxPrepMinutes"
							label="Maximum cooking time per meal (minutes)"
							hint="Optional. Leave empty for no limit."
							type="number"
							inputMode="numeric"
							min={5}
							max={600}
							className="w-32"
						/>
					</FormSection>

					<div className="flex flex-wrap items-center gap-4">
						<Button type="submit" size="lg" disabled={pending}>
							{pending
								? 'Saving…'
								: isEditing
									? 'Save preferences'
									: 'Finish onboarding'}
						</Button>
					</div>
				</form>
			</FormProvider>
		</>
	);
}
