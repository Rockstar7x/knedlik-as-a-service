import { cacheLife } from 'next/cache';

async function CurrentYear() {
	'use cache';
	cacheLife('days');
	return new Date().getFullYear();
}

export function SiteFooter() {
	return (
		<footer className="mt-auto bg-primary text-primary-foreground">
			<div className="flex items-center justify-center gap-x-6 gap-y-1 p-1 text-sm">
				<span className="font-semibold">Knedlík as a Service</span>
				<span className="text-primary-foreground/75">
					PV247 · <CurrentYear />
				</span>
			</div>
		</footer>
	);
}
