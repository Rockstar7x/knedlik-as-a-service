import Link from 'next/link';
import { Suspense } from 'react';

import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getMyPreferences } from '@/lib/data/preferences';
import { getMyProfile } from '@/lib/data/profiles';

import { HowItWorks } from './_home/how-it-works';
import { PlanPreview } from './_home/plan-preview';
import { TodayOverview } from './_home/today-overview';
import { TodayOverviewSkeleton } from './_home/today-overview-skeleton';

async function UserSection() {
	const profile = await getMyProfile();

	if (!profile) {
		return (
			<Link href="/auth/sign-up" className={buttonVariants({ size: 'lg' })}>
				Get started for free
			</Link>
		);
	}

	const preferences = await getMyPreferences('/');

	return (
		<div className="flex flex-col items-start gap-2">
			<p className="text-lg font-medium">
				Welcome back, {profile.name ?? profile.email}!
			</p>
			{preferences ? (
				<Link href="/plans" className={buttonVariants({ size: 'lg' })}>
					Open your meal plans
				</Link>
			) : (
				<>
					<p className="text-muted-foreground">
						First, tell us what you like to eat.
					</p>
					<Link href="/onboarding" className={buttonVariants({ size: 'lg' })}>
						Set up your preferences
					</Link>
				</>
			)}
		</div>
	);
}

/** Same rows as the tallest state of UserSection: greeting, hint, button. */
function UserSectionSkeleton() {
	return (
		<div className="flex flex-col items-start gap-2">
			<Skeleton className="h-7 w-56" />
			<Skeleton className="h-6 w-64" />
			<Skeleton className="h-9 w-48 rounded-lg" />
		</div>
	);
}

/**
 * Below the hero: a preview of the product for visitors, the day at a glance
 * for signed-in users with preferences.
 */
async function HomeContent() {
	const profile = await getMyProfile();

	if (!profile) {
		return (
			<>
				<PlanPreview />
				<HowItWorks />
			</>
		);
	}

	const preferences = await getMyPreferences('/');
	if (!preferences) {
		return <HowItWorks />;
	}

	return <TodayOverview />;
}

export default function Home() {
	return (
		<div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-12 px-6 pb-6">
			<main id="main" className="flex flex-col gap-12">
				<section className="flex flex-col items-start gap-4">
					<h1 className="text-4xl font-bold tracking-tight">
						Stop deciding what to cook.
					</h1>
					<p className="max-w-xl text-lg text-muted-foreground">
						Tell us what you like and which appliances you have. We plan your
						week of meals and write the shopping list for you.
					</p>
					{/* Reserves the height of the tallest state, so neither the
              skeleton nor a shorter state moves the content below. */}
					<div className="min-h-26">
						<Suspense fallback={<UserSectionSkeleton />}>
							<UserSection />
						</Suspense>
					</div>
				</section>

				<Suspense fallback={<TodayOverviewSkeleton />}>
					<HomeContent />
				</Suspense>
			</main>
		</div>
	);
}
