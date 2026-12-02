import { CheckIcon } from "lucide-react";

type ChoiceGroupProps = {
  name: string;
  legend: string;
  hint?: string;
  /** checkbox = pick any number, radio = pick exactly one. */
  type?: "checkbox" | "radio";
  options: Record<string, string>;
  checked: string[];
  errors?: string[];
};

/** A group of checkboxes or radio buttons that all submit under one name. */
export function ChoiceGroup({
  name,
  legend,
  hint,
  type = "checkbox",
  options,
  checked,
  errors,
}: ChoiceGroupProps) {
  const hintId = `${name}-hint`;
  const errorId = `${name}-error`;
  const hasErrors = !!errors?.length;
  const describedBy =
    [hint && hintId, hasErrors && errorId].filter(Boolean).join(" ") ||
    undefined;

  return (
    <fieldset
      className="grid gap-2"
      aria-describedby={describedBy}
      aria-invalid={hasErrors || undefined}
    >
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      {hint && (
        <p id={hintId} className="-mt-1 text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {Object.entries(options).map(([value, label]) => (
          <label
            key={value}
            className="group inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-4xl border border-input bg-card px-3 text-sm font-medium transition-colors select-none hover:bg-muted has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-checked:hover:bg-primary/90 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            {/* Native input keeps FormData and keyboard support; the chip is its visual. */}
            <input
              type={type}
              name={name}
              value={value}
              defaultChecked={checked.includes(value)}
              className="sr-only"
            />
            <CheckIcon
              aria-hidden
              className="hidden size-3.5 group-has-checked:block"
            />
            {label}
          </label>
        ))}
      </div>
      {hasErrors && (
        <p id={errorId} className="text-sm text-destructive">
          {errors.join(" ")}
        </p>
      )}
    </fieldset>
  );
}
