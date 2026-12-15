import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';
import { requireUser } from '@/lib/auth/dal';

import { PasswordForm } from './password-form';

export const metadata: Metadata = {
	title: 'Change password'
};

// Protected page: visitors are sent to login. changePasswordAction() checks the
// user again, so this guard is only for showing the page.
async function ProtectedPasswordForm() {
	await requireUser('/profile/password');
	return <PasswordForm />;
}

export default function ChangePasswordPage() {
	return (
		<main id="main" className="mx-auto grid w-full max-w-md gap-6 px-6 pb-6">
			<div className="grid justify-items-start gap-2">
				<h1 className="text-2xl font-semibold">Change password</h1>
			</div>
			{/* requireUser() reads the session cookie, which is request-time data. */}
			<Suspense fallback={<Skeleton className="h-80 rounded-xl" />}>
				<ProtectedPasswordForm />
			</Suspense>
		</main>
	);
}
