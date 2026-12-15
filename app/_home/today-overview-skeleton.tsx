import { Skeleton } from '@/components/ui/skeleton';

/** Same layout as TodayOverview with meals, so nothing jumps when it loads. */
export function TodayOverviewSkeleton() {
	return (
		<div className="grid gap-6">
			<div className="grid gap-2">
				<Skeleton className="h-4 w-16" />
				<Skeleton className="h-8 w-48" />
			</div>
			<div className="grid gap-6 lg:grid-cols-[1fr_16rem]">
				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					<Skeleton className="h-32 rounded-xl" />
					<Skeleton className="h-32 rounded-xl" />
					<Skeleton className="h-32 rounded-xl" />
				</div>
				<Skeleton className="h-32 rounded-xl" />
			</div>
		</div>
	);
}
