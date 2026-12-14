'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';

import { signIn } from '@/app/auth/actions';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle
} from '@/components/ui/card';
import { loginSchema, type LoginValues } from '@/lib/validation/auth';

export function LoginForm() {
	// Where proxy.ts / requireUser() wanted to send the user. The server
	// validates it, so a tampered value only falls back to "/".
	const next = useSearchParams().get('next') ?? '/';

	const form = useForm<LoginValues>({
		resolver: zodResolver(loginSchema),
		defaultValues: { email: '', password: '' }
	});
	const { errors, isSubmitting } = form.formState;
	const fieldErrors = (message?: string) => (message ? [message] : undefined);

	const onSubmit = async (values: LoginValues) => {
		const result = await signIn({ ...values, next });
		if (result.formError) {
			form.setError('root', { message: result.formError });
		}
	};

	return (
		<Card className="w-full max-w-sm">
			<CardHeader>
				<CardTitle>Log in</CardTitle>
				<CardDescription>Enter your email and password.</CardDescription>
			</CardHeader>
			<CardContent>
				<form
					onSubmit={form.handleSubmit(onSubmit)}
					noValidate
					className="flex flex-col gap-4"
				>
					<FormField
						label="Email"
						type="email"
						autoComplete="email"
						errors={fieldErrors(errors.email?.message)}
						{...form.register('email')}
					/>
					<FormField
						label="Password"
						type="password"
						autoComplete="current-password"
						errors={fieldErrors(errors.password?.message)}
						{...form.register('password')}
					/>
					{errors.root?.message && (
						<p role="alert" className="text-sm text-destructive">
							{errors.root.message}
						</p>
					)}
					<Button type="submit" disabled={isSubmitting}>
						{isSubmitting ? 'Logging in…' : 'Log in'}
					</Button>
					<p className="text-center text-sm">
						Don&apos;t have an account?{' '}
						<Link href="/auth/sign-up" className="underline underline-offset-4">
							Sign up
						</Link>
					</p>
				</form>
			</CardContent>
		</Card>
	);
}
