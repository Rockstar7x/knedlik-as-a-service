'use client';

import { useActionState } from 'react';
import { toast } from 'sonner';

import { updateName, type ProfileFormState } from '@/app/profile/actions';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

const initialState: ProfileFormState = {};

export function AccountForm({
	name,
	email
}: {
	name: string | null;
	email: string;
}) {
	const [state, formAction, pending] = useActionState(
		async (prev: ProfileFormState, formData: FormData) => {
			const next = await updateName(prev, formData);
			if (next.saved) toast.success('Name saved.');
			return next;
		},
		initialState
	);

	return (
		<Card>
			<CardContent>
				<form action={formAction} noValidate className="grid gap-4">
					<FormField
						name="name"
						label="Name"
						autoComplete="name"
						// After a failed save, show what the user typed.
						defaultValue={state.name ?? name ?? ''}
						errors={state.fieldErrors?.name}
					/>
					<FormField
						name="email"
						label="Email"
						type="email"
						value={email}
						readOnly
						hint="Your email address cannot be changed."
					/>
					<div className="flex gap-3">
						<Button type="submit" disabled={pending}>
							{pending ? 'Saving…' : 'Save name'}
						</Button>
					</div>
					{state.formError && (
						<p role="alert" className="text-sm text-destructive">
							{state.formError}
						</p>
					)}
				</form>
			</CardContent>
		</Card>
	);
}
