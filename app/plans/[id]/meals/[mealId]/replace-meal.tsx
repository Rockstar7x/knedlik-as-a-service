"use client";

import { Loader2Icon } from "lucide-react";
import { useActionState, useState } from "react";
import { FormField } from "@/components/form-field";
import { FormSection } from "@/components/form-section";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  MAX_MEAL_NAME_LENGTH,
  MAX_REPLACEMENT_NOTE_LENGTH,
} from "@/lib/validation/meal-replacement";
import {
  completeMeal,
  type CompleteMealFormState,
  suggestReplacement,
  type SuggestReplacementFormState,
} from "./actions";

type ReplaceMealProps = {
  planId: string;
  mealId: string;
};

type Mode = "suggest" | "name";

const initialSuggestState: SuggestReplacementFormState = {};
const initialCompleteState: CompleteMealFormState = {};

function SubmitRow({
  pending,
  label,
  formError,
}: {
  pending: boolean;
  label: string;
  formError?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button type="submit" disabled={pending}>
        {pending && <Loader2Icon className="animate-spin" />}
        {pending ? "Replacing…" : label}
      </Button>
      {pending && (
        <p role="status" className="text-sm text-muted-foreground">
          This can take a while. Please keep this page open.
        </p>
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
  const [state, formAction, pending] = useActionState(
    suggestReplacement,
    initialSuggestState,
  );
  const errors = state.fieldErrors?.note;
  const hasErrors = !!errors?.length;

  return (
    <form action={formAction} noValidate className="grid gap-4">
      <input type="hidden" name="planId" value={planId} />
      <input type="hidden" name="mealId" value={mealId} />

      <div className="grid gap-2">
        <Label htmlFor="note">What would you like to change?</Label>
        <Textarea
          id="note"
          name="note"
          placeholder="e.g. something without meat, faster to cook"
          maxLength={MAX_REPLACEMENT_NOTE_LENGTH}
          defaultValue={state.values?.note}
          aria-invalid={hasErrors || undefined}
          aria-describedby={hasErrors ? "note-error" : undefined}
        />
        {hasErrors && (
          <p id="note-error" className="text-sm text-destructive">
            {errors.join(" ")}
          </p>
        )}
      </div>

      <SubmitRow
        pending={pending}
        label="Suggest a replacement"
        formError={state.formError}
      />
    </form>
  );
}

function CompleteForm({ planId, mealId }: ReplaceMealProps) {
  const [state, formAction, pending] = useActionState(
    completeMeal,
    initialCompleteState,
  );

  return (
    <form action={formAction} noValidate className="grid gap-4">
      <input type="hidden" name="planId" value={planId} />
      <input type="hidden" name="mealId" value={mealId} />

      <FormField
        name="mealName"
        label="Name of the meal"
        hint="We fill in the ingredients, steps and nutrition."
        placeholder="e.g. Svíčková with dumplings"
        maxLength={MAX_MEAL_NAME_LENGTH}
        defaultValue={state.values?.mealName}
        errors={state.fieldErrors?.mealName}
      />

      <SubmitRow
        pending={pending}
        label="Use this meal"
        formError={state.formError}
      />
    </form>
  );
}

export function ReplaceMeal({ planId, mealId }: ReplaceMealProps) {
  const [mode, setMode] = useState<Mode>("suggest");

  return (
    <FormSection
      title="Replace this meal"
      description="The recipe and the shopping list are updated. New and changed shopping items become unchecked."
    >
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant={mode === "suggest" ? "default" : "outline"}
          aria-pressed={mode === "suggest"}
          onClick={() => setMode("suggest")}
        >
          Suggest something else
        </Button>
        <Button
          type="button"
          variant={mode === "name" ? "default" : "outline"}
          aria-pressed={mode === "name"}
          onClick={() => setMode("name")}
        >
          I know what I want
        </Button>
      </div>

      {mode === "suggest" ? (
        <SuggestForm planId={planId} mealId={mealId} />
      ) : (
        <CompleteForm planId={planId} mealId={mealId} />
      )}
    </FormSection>
  );
}
