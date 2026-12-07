'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { toast } from 'sonner';

/**
 * Confirms a new plan. The action that generates it redirects here with
 * ?created=1; the toast shows once and the parameter is removed, so a reload
 * or a shared link does not show it again.
 */
export function PlanCreatedToast() {
	const searchParams = useSearchParams();
	const pathname = usePathname();
	const router = useRouter();
	const created = searchParams.get('created') === '1';

	useEffect(() => {
		if (!created) return;
		// A fixed id: if the effect runs twice (Strict Mode), there is still one toast.
		toast.success('Your meal plan is ready.', { id: 'plan-created' });
		router.replace(pathname, { scroll: false });
	}, [created, pathname, router]);

	return null;
}
