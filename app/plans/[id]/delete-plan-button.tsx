"use client";

import { Loader2Icon, Trash2Icon } from "lucide-react";
import { useActionState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { deletePlan, type DeletePlanState } from "./actions";

const initialState: DeletePlanState = {};

export function DeletePlanButton({ planId }: { planId: string }) {
  const [state, formAction, pending] = useActionState(deletePlan, initialState);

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
        {state.formError && !pending && (
          <p role="alert" className="text-sm text-destructive">
            {state.formError}
          </p>
        )}
        <form action={formAction}>
          <input type="hidden" name="planId" value={planId} />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              type="submit"
              variant="destructive"
              disabled={pending}
            >
              {pending && <Loader2Icon className="animate-spin" />}
              {pending ? "Deleting…" : "Delete plan"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
