'use client';

import { useMutation } from '@tanstack/react-query';
import { Loader2Icon, Trash2Icon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { unwrap } from '@/lib/action-result';

import { deletePlanAction } from './actions';

const useDeletePlanMutation = (planId: string) =>
	useMutation({
		mutationFn: async () => unwrap(await deletePlanAction(planId))
	});

export function DeletePlanButton({ planId }: { planId: string }) {
	const router = useRouter();
	const mutation = useDeletePlanMutation(planId);
	const pending = mutation.isPending || mutation.isSuccess;

	return (
		<AlertDialog>
			<AlertDialogTrigger render={<Button variant="destructive" />}>
				<Trash2Icon />
				Delete plan
			</AlertDialogTrigger>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Delete this meal plan?</AlertDialogTitle>
					<AlertDialogDescription>
						Its meals, recipes and shopping list are deleted too. You can then
						generate a new plan for this week, if it is this week or the next
						one.
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
					<AlertDialogAction
						variant="destructive"
						disabled={pending}
						onClick={() =>
							mutation.mutate(undefined, {
								onSuccess: () => {
									toast.success('Meal plan deleted.');
									router.push('/plans');
								},
								onError: error => toast.error(error.message)
							})
						}
					>
						{pending && <Loader2Icon className="animate-spin" />}
						{pending ? 'Deleting…' : 'Delete plan'}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
