import type { Metadata } from 'next';

import {
	Card,
	CardDescription,
	CardHeader,
	CardTitle
} from '@/components/ui/card';

export const metadata: Metadata = {
	title: 'Check your email'
};

export default function SignUpSuccessPage() {
	return (
		<main id="main" className="flex flex-1 items-center justify-center p-6">
			<Card className="w-full max-w-sm">
				<CardHeader>
					<CardTitle>
						<h1>Check your email</h1>
					</CardTitle>
					<CardDescription>
						We sent you a link to confirm your account. Click it and you will be
						logged in.
					</CardDescription>
				</CardHeader>
			</Card>
		</main>
	);
}
