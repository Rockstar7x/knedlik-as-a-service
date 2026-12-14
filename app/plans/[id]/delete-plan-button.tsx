'use client';

import { Loader2Icon, Trash2Icon } from 'lucide-react';
import { useForm } from 'react-hook-form';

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

import { deletePlan } from './actions';

export function DeletePlanButton({ planId }: { planId: string }) {
	const form = useForm();
	const { errors, isSubmitting: pending } = form.formState;

	const onSubmit = async () => {
		const result = await deletePlan(planId);
		if (result.formError) {
			form.setError('root', { message: result.formError });
		}
	};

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
				{errors.root?.message && !pending && (
					<p role="alert" className="text-sm text-destructive">
						{errors.root.message}
					</p>
				)}
				<form onSubmit={form.handleSubmit(onSubmit)}>
					<AlertDialogFooter>
						<AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
						<AlertDialogAction
							type="submit"
							variant="destructive"
							disabled={pending}
						>
							{pending && <Loader2Icon className="animate-spin" />}
							{pending ? 'Deleting…' : 'Delete plan'}
						</AlertDialogAction>
					</AlertDialogFooter>
				</form>
			</AlertDialogContent>
		</AlertDialog>
	);
}
