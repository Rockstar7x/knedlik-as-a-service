import type { ComponentProps } from 'react';
import { useFormContext } from 'react-hook-form';

import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

type FormTextareaProps = ComponentProps<typeof Textarea> & {
	name: string;
	label: string;
};

export function FormTextarea({
	name,
	label,
	...textareaProps
}: FormTextareaProps) {
	const {
		register,
		formState: { errors }
	} = useFormContext();
	const message = errors[name]?.message;
	const error = typeof message === 'string' ? message : undefined;
	const errorId = `${name}-error`;

	return (
		<div className="grid gap-2">
			<Label htmlFor={name}>{label}</Label>
			<Textarea
				id={name}
				aria-invalid={!!error || undefined}
				aria-describedby={error ? errorId : undefined}
				{...textareaProps}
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
