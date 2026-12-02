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

export type NewPlanFormValues = {
  mealTypes: string[];
  categories: string[];
  appliances: string[];
  servings: string;
};

export function NewPlanForm({
  week,
  defaults,
}: {
  week: string;
  defaults: NewPlanFormValues;
}) {
  return (
    <form noValidate className="grid gap-6">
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
          checked={defaults.mealTypes}
        />

        <ChoiceGroup
          name="categories"
          legend="Preferred categories"
          hint={`Optional, at most ${MAX_CATEGORIES}.`}
          options={CATEGORY_LABELS}
          checked={defaults.categories}
        />

        <ChoiceGroup
          name="appliances"
          legend="Available appliances"
          hint="At least one."
          options={APPLIANCE_LABELS}
          checked={defaults.appliances}
        />

        <FormField
          name="servings"
          label="Number of servings"
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_SERVINGS}
          className="w-24"
          defaultValue={defaults.servings}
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
          />
        </div>
      </FormSection>

      <Button type="submit" size="lg" className="justify-self-start">
        Generate plan
      </Button>
    </form>
  );
}
