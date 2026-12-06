'use client';

import { useActionState } from 'react';
import { toast } from 'sonner';

import { changePassword, type ProfileFormState } from '@/app/profile/actions';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

const initialState: ProfileFormState = {};

export function PasswordForm() {
	const [state, formAction, pending] = useActionState(
		async (prev: ProfileFormState, formData: FormData) => {
			const next = await changePassword(prev, formData);
			if (next.saved) toast.success('Your password was changed.');
			return next;
		},
		initialState
	);

	return (
		<Card>
			<CardContent>
				<form action={formAction} noValidate className="grid gap-4">
					<FormField
						name="currentPassword"
						label="Current password"
						type="password"
						autoComplete="current-password"
						errors={state.fieldErrors?.currentPassword}
					/>
					<FormField
						name="password"
						label="New password"
						type="password"
						autoComplete="new-password"
						hint="At least 8 characters."
						errors={state.fieldErrors?.password}
					/>
					<FormField
						name="repeatPassword"
						label="Repeat new password"
						type="password"
						autoComplete="new-password"
						errors={state.fieldErrors?.repeatPassword}
					/>
					<div>
						<Button type="submit" disabled={pending}>
							{pending ? 'Changing…' : 'Change password'}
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
