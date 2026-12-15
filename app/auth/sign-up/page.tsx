import type { Metadata } from 'next';

import { SignUpForm } from './sign-up-form';

export const metadata: Metadata = {
	title: 'Sign up'
};

export default function SignUpPage() {
	return (
		<main id="main" className="flex flex-1 items-center justify-center p-6">
			<SignUpForm />
		</main>
	);
}
