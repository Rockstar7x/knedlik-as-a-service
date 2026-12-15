'use client';

import { Button } from '@/components/ui/button';

import './globals.css';

export default function GlobalError({
	retry
}: {
	error: unknown;
	retry: () => void;
}) {
	return (
		<html lang="en" className="h-full antialiased">
			<body className="flex min-h-full flex-col">
				<title>Something went wrong | KaaS</title>
				<main
					id="main"
					className="flex flex-1 items-center justify-center px-6"
				>
					<div className="flex max-w-md flex-col items-center gap-4 text-center">
						<h1 className="text-2xl font-semibold">Something went wrong</h1>
						<p className="text-muted-foreground">
							The app could not be loaded. It is probably a temporary problem,
							please try again.
						</p>
						<Button onClick={() => retry()}>Try again</Button>
					</div>
				</main>
			</body>
		</html>
	);
}
