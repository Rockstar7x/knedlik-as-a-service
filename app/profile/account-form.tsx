'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { updateNameAction } from '@/app/profile/actions';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { unwrap } from '@/lib/action-result';
import { updateNameSchema, type UpdateNameValues } from '@/lib/validation/auth';

const useUpdateNameMutation = () =>
	useMutation({
		mutationFn: async (values: UpdateNameValues) =>
			unwrap(await updateNameAction(values))
	});

export function AccountForm({
	name,
	email
}: {
	name: string | null;
	email: string;
}) {
	const form = useForm<UpdateNameValues>({
		resolver: zodResolver(updateNameSchema),
		defaultValues: { name: name ?? '' }
	});
	const mutation = useUpdateNameMutation();

	const onSubmit = (values: UpdateNameValues) =>
		mutation.mutate(values, {
			onSuccess: () => {
				form.reset(values);
				toast.success('Name saved.');
			},
			onError: error => toast.error(error.message)
		});

	return (
		<Card>
			<CardContent className="grid gap-4">
				<div className="grid gap-1">
					<p className="text-sm font-medium">Email: </p>
					<p>{email}</p>
				</div>
				<FormProvider {...form}>
					<form
						onSubmit={form.handleSubmit(onSubmit)}
						noValidate
						className="grid gap-4"
					>
						<FormField name="name" label="Name" autoComplete="name" />
						<div className="flex gap-3">
							<Button type="submit" disabled={mutation.isPending}>
								{mutation.isPending ? 'Saving…' : 'Save name'}
							</Button>
						</div>
					</form>
				</FormProvider>
			</CardContent>
		</Card>
	);
}
