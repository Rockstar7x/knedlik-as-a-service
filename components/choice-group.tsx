import { CheckIcon } from 'lucide-react';
import { useFormContext } from 'react-hook-form';

type ChoiceGroupProps = {
	name: string;
	legend: string;
	hint?: string;
	type?: 'checkbox' | 'radio';
	options: Record<string, string>;
};

export function ChoiceGroup({
	name,
	legend,
	hint,
	type = 'checkbox',
	options
}: ChoiceGroupProps) {
	const {
		register,
		formState: { errors }
	} = useFormContext();
	const message = errors[name]?.message;
	const error = typeof message === 'string' ? message : undefined;

	const hintId = `${name}-hint`;
	const errorId = `${name}-error`;
	const describedBy =
		[hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined;

	return (
		<fieldset
			className="grid gap-2"
			aria-describedby={describedBy}
			aria-invalid={!!error || undefined}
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
						<input
							type={type}
							value={value}
							className="sr-only"
							{...register(name)}
						/>
						<CheckIcon
							aria-hidden
							className="hidden size-3.5 group-has-checked:block"
						/>
						{label}
					</label>
				))}
			</div>
			{error && (
				<p id={errorId} className="text-sm text-destructive">
					{error}
				</p>
			)}
		</fieldset>
	);
}
