import { Loader2Icon } from 'lucide-react';

import { Button } from '@/components/ui/button';

export function SubmitRow({
	pending,
	label
}: {
	pending: boolean;
	label: string;
}) {
	return (
		<div className="flex flex-wrap items-center gap-4">
			<Button type="submit" disabled={pending}>
				{pending && <Loader2Icon className="animate-spin" />}
				{pending ? 'Replacing…' : label}
			</Button>
			{pending && (
				<output className="block text-sm text-muted-foreground">
					This can take a while. Please keep this page open.
				</output>
			)}
		</div>
	);
}
