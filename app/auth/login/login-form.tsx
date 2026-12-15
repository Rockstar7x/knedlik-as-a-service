'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { signInAction } from '@/app/auth/actions';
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
import {
	type LoginInput,
	loginSchema,
	type LoginValues
} from '@/lib/validation/auth';

const useLoginMutation = () =>
	useMutation({
		mutationFn: async (input: LoginInput) => unwrap(await signInAction(input))
	});

export function LoginForm() {
	const router = useRouter();
	const form = useForm<LoginValues>({
		resolver: zodResolver(loginSchema),
		defaultValues: { email: '', password: '' }
	});
	const mutation = useLoginMutation();
	const pending = mutation.isPending || mutation.isSuccess;

	const onSubmit = (values: LoginValues) =>
		mutation.mutate(
			{
				...values,
				next: new URLSearchParams(window.location.search).get('next') ?? '/'
			},
			{
				onSuccess: ({ redirectTo }) => router.push(redirectTo),
				onError: error => toast.error(error.message)
			}
		);

	return (
		<Card className="w-full max-w-sm">
			<CardHeader>
				<CardTitle>
					<h1>Log in</h1>
				</CardTitle>
				<CardDescription>Enter your email and password.</CardDescription>
			</CardHeader>
			<CardContent>
				<FormProvider {...form}>
					<form
						onSubmit={form.handleSubmit(onSubmit)}
						noValidate
						className="flex flex-col gap-4"
					>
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
							autoComplete="current-password"
						/>
						<Button type="submit" disabled={pending}>
							{pending ? 'Logging in…' : 'Log in'}
						</Button>
						<p className="text-center text-sm">
							Don't have an account?{' '}
							<Link
								href="/auth/sign-up"
								className="underline underline-offset-4"
							>
								Sign up
							</Link>
						</p>
					</form>
				</FormProvider>
			</CardContent>
		</Card>
	);
}
