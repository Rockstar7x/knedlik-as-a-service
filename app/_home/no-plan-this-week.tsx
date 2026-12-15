import { CalendarPlusIcon } from 'lucide-react';
import Link from 'next/link';

import { buttonVariants } from '@/components/ui/button';

export function NoPlanThisWeek({ weekStart }: { weekStart: string }) {
	return (
		<section
			aria-labelledby="today"
			className="flex flex-col items-start gap-4 rounded-2xl bg-accent/60 p-6 sm:flex-row sm:items-center sm:justify-between"
		>
			<div className="flex items-start gap-3">
				<CalendarPlusIcon
					className="mt-0.5 size-5 shrink-0 text-accent-foreground"
					aria-hidden
				/>
				<div className="grid gap-1">
					<h2 id="today" className="font-semibold">
						No plan for this week yet
					</h2>
					<p className="text-sm text-muted-foreground">
						We plan from today until Sunday, using your preferences.
					</p>
				</div>
			</div>
			<Link href={`/plans/new?week=${weekStart}`} className={buttonVariants()}>
				Plan this week
			</Link>
		</section>
	);
}
