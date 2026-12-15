'use client'; // Error boundaries must be Client Components.

import Link from 'next/link';
import { useEffect } from 'react';

import { Button, buttonVariants } from '@/components/ui/button';

// Unexpected errors of any page, e.g. the database is not reachable. Errors
// the user can fix (validation, AI not available) are shown in the forms.
// The root layout stays, so the header is still there.
export default function Error({
	error,
	retry
}: {
	error: unknown;
	retry: () => void;
}) {
	useEffect(() => {
		console.error(error);
	}, [error]);

	// In production, errors from Server Components carry only this hash; it
	// matches the error in the server logs.
	const digest =
		error instanceof Error &&
		'digest' in error &&
		typeof error.digest === 'string'
			? error.digest
			: null;

	return (
		<main
			id="main"
			className="flex flex-1 items-center justify-center px-6 pb-24"
		>
			<div className="flex max-w-md flex-col items-center gap-4 text-center">
				<h1 className="text-2xl font-semibold">Something went wrong</h1>
				<p className="text-muted-foreground">
					We could not load this page. It is probably a temporary problem,
					please try again.
				</p>
				<div className="mt-2 flex flex-wrap justify-center gap-2">
					<Button onClick={() => retry()}>Try again</Button>
					<Link href="/" className={buttonVariants({ variant: 'outline' })}>
						Back to home
					</Link>
				</div>
				{digest && (
					<p className="text-xs text-muted-foreground">Error ID: {digest}</p>
				)}
			</div>
		</main>
	);
}
