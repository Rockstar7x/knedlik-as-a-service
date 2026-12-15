import type { Metadata } from 'next';

import { LoginForm } from './login-form';

export const metadata: Metadata = {
	title: 'Log in'
};

export default function LoginPage() {
	return (
		<main id="main" className="flex flex-1 items-center justify-center p-6">
			<LoginForm />
		</main>
	);
}
