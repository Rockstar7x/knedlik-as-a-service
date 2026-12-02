"use client";

import { ChoiceGroup } from "@/components/choice-group";
import { FormField } from "@/components/form-field";
import { FormSection } from "@/components/form-section";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  APPLIANCE_LABELS,
  CATEGORY_LABELS,
  MEAL_TYPE_LABELS,
} from "@/lib/labels";
import { MAX_NOTE_LENGTH } from "@/lib/validation/plan";
import { MAX_CATEGORIES, MAX_SERVINGS } from "@/lib/validation/preferences";
import { generatePlan, NewPlanFormState } from "./actions";
import { useActionState } from "react";
import { Loader2Icon } from "lucide-react";

export type NewPlanFormValues = {
  mealTypes: string[];
  categories: string[];
  appliances: string[];
  servings: string;
};

const initialState: NewPlanFormState = {};

export function NewPlanForm({
  week,
  defaults,
}: {
  week: string;
  defaults: NewPlanFormValues;
}) {
  const [state, formAction, pending] = useActionState(
    generatePlan,
    initialState,
  );
  const values = state.values ?? defaults;
  return (
    <form noValidate className="grid gap-6" action={formAction}>
      <input type="hidden" name="week" value={week} />

      <FormSection
        title="Plan settings"
        description="Prefilled from your profile. Changes apply only to this plan."
      >
        <ChoiceGroup
          name="mealTypes"
          legend="Meals of the day"
          hint="At least one."
          options={MEAL_TYPE_LABELS}
          checked={values.mealTypes}
          errors={state.fieldErrors?.mealTypes}
        />

        <ChoiceGroup
          name="categories"
          legend="Preferred categories"
          hint={`Optional, at most ${MAX_CATEGORIES}.`}
          options={CATEGORY_LABELS}
          checked={values.categories}
          errors={state.fieldErrors?.categories}
        />

        <ChoiceGroup
          name="appliances"
          legend="Available appliances"
          hint="At least one."
          options={APPLIANCE_LABELS}
          checked={values.appliances}
          errors={state.fieldErrors?.appliances}
        />

        <FormField
          name="servings"
          label="Number of servings"
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_SERVINGS}
          className="w-24"
          defaultValue={values.servings}
          errors={state.fieldErrors?.servings}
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
            name="note"
            placeholder="e.g. use up the zucchini, no fish this week"
            maxLength={MAX_NOTE_LENGTH}
            defaultValue={state.values?.note}
          />
        </div>
      </FormSection>

      <div className="flex flex-wrap items-center gap-4">
        <Button
          type="submit"
          size="lg"
          className="justify-self-start"
          disabled={pending}
        >
          {pending && <Loader2Icon className="animate-spin" />}
          {pending ? "Generating…" : "Generate plan"}
        </Button>
        {pending && (
          <p role="status" className="text-sm text-muted-foreground">
            This can take up to a minute. Please keep this page open.
          </p>
        )}
        {state.formError && !pending && (
          <p role="alert" className="text-sm text-destructive">
            {state.formError}
          </p>
        )}
      </div>
    </form>
  );
}
