import type { ComponentProps } from 'react';
import { useFormContext } from 'react-hook-form';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type FormFieldProps = ComponentProps<typeof Input> & {
	name: string;
	label: string;
	hint?: string;
};

export function FormField({
	name,
	label,
	hint,
	...inputProps
}: FormFieldProps) {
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
		<div className="grid gap-2">
			<Label htmlFor={name}>{label}</Label>
			{hint && (
				<p id={hintId} className="-mt-1 text-sm text-muted-foreground">
					{hint}
				</p>
			)}
			<Input
				id={name}
				aria-invalid={!!error || undefined}
				aria-describedby={describedBy}
				{...inputProps}
				{...register(name)}
			/>
			{error && (
				<p id={errorId} className="text-sm text-destructive">
					{error}
				</p>
			)}
		</div>
	);
}
