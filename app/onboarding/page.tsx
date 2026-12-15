import type { Metadata } from 'next';
import { Suspense } from 'react';

import {
	FIRST_TIME_DEFAULTS,
	toFormValues
} from '@/components/onboarding/form-values';
import { OnboardingForm } from '@/components/onboarding/onboarding-form';
import { Skeleton } from '@/components/ui/skeleton';
import { getMyPreferences } from '@/lib/data/preferences';

export const metadata: Metadata = {
	title: 'Onboarding'
};

// Protected page: getMyPreferences() calls requireUser(), which redirects
// visitors to login. proxy.ts redirects earlier too, but this page does not
// depend on it.

async function PreferencesFormLoader() {
	const preferences = await getMyPreferences('/onboarding');

	if (!preferences) {
		return <OnboardingForm defaults={FIRST_TIME_DEFAULTS} mode="onboarding" />;
	}

	return <OnboardingForm defaults={toFormValues(preferences)} mode="edit" />;
}

function PreferencesFormSkeleton() {
	return (
		<div className="grid gap-6">
			<Skeleton className="h-14 w-2/3" />
			<Skeleton className="h-96 rounded-xl" />
			<Skeleton className="h-64 rounded-xl" />
		</div>
	);
}

export default function OnboardingPage() {
	return (
		<main id="main" className="mx-auto grid w-full max-w-4xl gap-8 px-6 pb-6">
			{/* Reads the session cookie, which is request-time data. */}
			<Suspense fallback={<PreferencesFormSkeleton />}>
				<PreferencesFormLoader />
			</Suspense>
		</main>
	);
}
