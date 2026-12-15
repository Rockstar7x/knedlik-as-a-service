'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { signUpAction } from '@/app/auth/actions';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle
} from '@/components/ui/card';
import { unwrap } from '@/lib/action-result';
import { signUpSchema, type SignUpValues } from '@/lib/validation/auth';

const useSignUpMutation = () =>
	useMutation({
		mutationFn: async (values: SignUpValues) =>
			unwrap(await signUpAction(values))
	});

export function SignUpForm() {
	const router = useRouter();
	const form = useForm<SignUpValues>({
		resolver: zodResolver(signUpSchema),
		defaultValues: { name: '', email: '', password: '', repeatPassword: '' }
	});
	const mutation = useSignUpMutation();
	const pending = mutation.isPending || mutation.isSuccess;

	const onSubmit = (values: SignUpValues) =>
		mutation.mutate(values, {
			onSuccess: ({ redirectTo }) => router.push(redirectTo),
			onError: error => toast.error(error.message)
		});

	return (
		<Card className="w-full max-w-sm">
			<CardHeader>
				<CardTitle>
					<h1>Sign up</h1>
				</CardTitle>
				<CardDescription>Create a new account.</CardDescription>
			</CardHeader>
			<CardContent>
				<FormProvider {...form}>
					<form
						onSubmit={form.handleSubmit(onSubmit)}
						noValidate
						className="flex flex-col gap-4"
					>
						<FormField name="name" label="Name" autoComplete="name" />
						<FormField
							name="email"
							label="Email"
							type="email"
							autoComplete="email"
						/>
						<FormField
							name="password"
							label="Password"
							type="password"
							autoComplete="new-password"
						/>
						<FormField
							name="repeatPassword"
							label="Repeat password"
							type="password"
							autoComplete="new-password"
						/>
						<Button type="submit" disabled={pending}>
							{pending ? 'Creating account…' : 'Sign up'}
						</Button>
						<p className="text-center text-sm">
							Already have an account?{' '}
							<Link href="/auth/login" className="underline underline-offset-4">
								Log in
							</Link>
						</p>
					</form>
				</FormProvider>
			</CardContent>
		</Card>
	);
}
