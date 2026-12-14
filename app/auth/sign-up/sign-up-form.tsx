'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useForm } from 'react-hook-form';

import { signUp } from '@/app/auth/actions';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle
} from '@/components/ui/card';
import { signUpSchema, type SignUpValues } from '@/lib/validation/auth';

export function SignUpForm() {
	const form = useForm<SignUpValues>({
		resolver: zodResolver(signUpSchema),
		defaultValues: { name: '', email: '', password: '', repeatPassword: '' }
	});
	const { errors, isSubmitting } = form.formState;
	const fieldErrors = (message?: string) => (message ? [message] : undefined);

	const onSubmit = async (values: SignUpValues) => {
		const result = await signUp(values);
		if (result.formError) {
			form.setError('root', { message: result.formError });
		}
	};

	return (
		<Card className="w-full max-w-sm">
			<CardHeader>
				<CardTitle>Sign up</CardTitle>
				<CardDescription>Create a new account.</CardDescription>
			</CardHeader>
			<CardContent>
				<form
					onSubmit={form.handleSubmit(onSubmit)}
					noValidate
					className="flex flex-col gap-4"
				>
					<FormField
						label="Name"
						autoComplete="name"
						errors={fieldErrors(errors.name?.message)}
						{...form.register('name')}
					/>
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
						autoComplete="new-password"
						errors={fieldErrors(errors.password?.message)}
						{...form.register('password')}
					/>
					<FormField
						label="Repeat password"
						type="password"
						autoComplete="new-password"
						errors={fieldErrors(errors.repeatPassword?.message)}
						{...form.register('repeatPassword')}
					/>
					{errors.root?.message && (
						<p role="alert" className="text-sm text-destructive">
							{errors.root.message}
						</p>
					)}
					<Button type="submit" disabled={isSubmitting}>
						{isSubmitting ? 'Creating account…' : 'Sign up'}
					</Button>
					<p className="text-center text-sm">
						Already have an account?{' '}
						<Link href="/auth/login" className="underline underline-offset-4">
							Log in
						</Link>
					</p>
				</form>
			</CardContent>
		</Card>
	);
}
