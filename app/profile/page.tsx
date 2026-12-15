import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';

import { AccountForm } from '@/app/profile/account-form';
import { toFormValues } from '@/components/onboarding/form-values';
import { OnboardingForm } from '@/components/onboarding/onboarding-form';
import { Skeleton } from '@/components/ui/skeleton';
import { requireUser } from '@/lib/auth/dal';
import { getMyPreferences } from '@/lib/data/preferences';
import { getMyProfile } from '@/lib/data/profiles';

export const metadata: Metadata = {
	title: 'Profile'
};

async function AccountDetails() {
	await requireUser('/profile');
	const profile = await getMyProfile();

	return (
		<AccountForm name={profile?.name ?? null} email={profile?.email ?? ''} />
	);
}

async function PreferencesSection() {
	const preferences = await getMyPreferences('/profile');

	// Preferences are first set in onboarding, which explains what they are for.
	if (!preferences) redirect('/onboarding');

	return <OnboardingForm defaults={toFormValues(preferences)} mode="profile" />;
}

export default function ProfilePage() {
	return (
		<main id="main" className="mx-auto grid w-full max-w-4xl gap-8 px-6 pb-6">
			<section className="grid gap-4">
				<h1 className="text-2xl font-semibold">Profile</h1>
				{/* Both sections read the session cookie, which is request-time data. */}
				<Suspense fallback={<Skeleton className="h-64 rounded-xl" />}>
					<AccountDetails />
				</Suspense>
			</section>

			<section className="grid gap-6">
				<Suspense
					fallback={
						<div className="grid gap-6">
							<Skeleton className="h-14 w-2/3" />
							<Skeleton className="h-96 rounded-xl" />
						</div>
					}
				>
					<PreferencesSection />
				</Suspense>
			</section>
		</main>
	);
}
