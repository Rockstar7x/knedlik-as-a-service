import { z } from 'zod';

export const safeRedirectPath = z
	.string()
	.regex(/^\/(?![/\\])/)
	.catch('/');

const email = z
	.string({ error: 'Email is required.' })
	.trim()
	.toLowerCase()
	.pipe(z.email('Enter a valid email address.'));

export const nameSchema = z
	.string({ error: 'Name is required.' })
	.trim()
	.min(1, 'Name is required.')
	.max(100, 'Name must be at most 100 characters.');

const newPassword = z
	.string({ error: 'Password is required.' })
	.min(8, 'Password must be at least 8 characters.')
	// bcrypt, used by Supabase Auth, ignores anything past 72 bytes.
	.max(72, 'Password must be at most 72 characters.');

const repeatPassword = z.string({ error: 'Please repeat your password.' });

export const signUpSchema = z
	.object({
		name: nameSchema,
		email,
		password: newPassword,
		repeatPassword
	})
	.refine(data => data.password === data.repeatPassword, {
		message: 'Passwords do not match.',
		path: ['repeatPassword']
	});

/** Profile: the user's name. */
export const updateNameSchema = z.object({ name: nameSchema });

/** Profile: changing the password of a signed-in user. */
export const changePasswordSchema = z
	.object({
		currentPassword: z
			.string({ error: 'Enter your current password.' })
			.min(1, 'Enter your current password.'),
		password: newPassword,
		repeatPassword
	})
	.refine(data => data.password === data.repeatPassword, {
		message: 'Passwords do not match.',
		path: ['repeatPassword']
	})
	.refine(data => data.password !== data.currentPassword, {
		message: 'The new password must differ from the current one.',
		path: ['password']
	});

export const loginSchema = z.object({
	email,
	password: z
		.string({ error: 'Password is required.' })
		.min(1, 'Password is required.')
});

export const loginInputSchema = loginSchema.extend({ next: safeRedirectPath });

export type SignUpValues = z.infer<typeof signUpSchema>;
export type LoginValues = z.infer<typeof loginSchema>;
export type LoginInput = z.input<typeof loginInputSchema>;

/** Query string of the link in the confirmation e-mail (/auth/confirm). */
export const confirmParamsSchema = z.object({
	token_hash: z.string().min(1).optional(),
	type: z
		.enum([
			'signup',
			'invite',
			'magiclink',
			'recovery',
			'email_change',
			'email'
		])
		.optional(),
	code: z.string().min(1).optional(),
	next: safeRedirectPath
});
