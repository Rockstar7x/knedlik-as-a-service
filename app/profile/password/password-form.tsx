'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { changePasswordAction } from '@/app/profile/actions';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { unwrap } from '@/lib/action-result';
import {
	changePasswordSchema,
	type ChangePasswordValues
} from '@/lib/validation/auth';

const useChangePasswordMutation = () =>
	useMutation({
		mutationFn: async (values: ChangePasswordValues) =>
			unwrap(await changePasswordAction(values))
	});

export function PasswordForm() {
	const form = useForm<ChangePasswordValues>({
		resolver: zodResolver(changePasswordSchema),
		defaultValues: { currentPassword: '', password: '', repeatPassword: '' }
	});
	const mutation = useChangePasswordMutation();

	const onSubmit = (values: ChangePasswordValues) =>
		mutation.mutate(values, {
			onSuccess: () => {
				form.reset();
				toast.success('Your password was changed.');
			},
			onError: error => toast.error(error.message)
		});

	return (
		<Card>
			<CardContent>
				<FormProvider {...form}>
					<form
						onSubmit={form.handleSubmit(onSubmit)}
						noValidate
						className="grid gap-4"
					>
						<FormField
							name="currentPassword"
							label="Current password"
							type="password"
							autoComplete="current-password"
						/>
						<FormField
							name="password"
							label="New password"
							type="password"
							autoComplete="new-password"
							hint="At least 8 characters."
						/>
						<FormField
							name="repeatPassword"
							label="Repeat new password"
							type="password"
							autoComplete="new-password"
						/>
						<div>
							<Button type="submit" disabled={mutation.isPending}>
								{mutation.isPending ? 'Changing…' : 'Change password'}
							</Button>
						</div>
					</form>
				</FormProvider>
			</CardContent>
		</Card>
	);
}
