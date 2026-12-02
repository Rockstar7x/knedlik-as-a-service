import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getMyPreferences } from "@/lib/data/preferences";
import { formatDay, getPlanDates, isPlannableWeek } from "@/lib/week";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getMyMealPlans } from "@/lib/data/meal-plans";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { NewPlanForm } from "./new-plan-form";

export const metadata: Metadata = {
  title: "New Plan",
};

export const maxDuration = 150;

type NewPlanProps = PageProps<"/plans/new">;

async function NewPlan({
  searchParams,
}: {
  searchParams: NewPlanProps["searchParams"];
}) {
  const { week } = await searchParams;
  await connection();
  if (typeof week !== "string" || !isPlannableWeek(week, new Date())) {
    notFound();
  }

  const returnTo = `/plans/new?week=${week}`;

  const preferences = await getMyPreferences(returnTo);
  if (!preferences) {
    redirect("/onboarding");
  }

  const existingPlans = await getMyMealPlans(returnTo);
  const existingPlan = existingPlans.find((plan) => plan.weekStart === week);

  if (existingPlan) {
    redirect(`/plans/${existingPlan.id}`);
  }

  const dates = getPlanDates(week, new Date());
  const firstDate = dates[0];
  const lastDate = dates[dates.length - 1];

  return (
    <>
      <div className="grid gap-2">
        <Link
          href="/plans"
          className={buttonVariants({
            variant: "ghost",
            size: "sm",
            className: "justify-self-start",
          })}
        >
          ← All plans
        </Link>
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold">New meal plan</h1>
          <p className="text-sm text-muted-foreground">
            {dates.length === 1
              ? formatDay(firstDate)
              : `${formatDay(firstDate)} – ${formatDay(lastDate)}`}{" "}
            · {dates.length} {dates.length === 1 ? "day" : "days"}
          </p>
          {dates.length < 7 && (
            <p className="text-sm text-muted-foreground">
              Planning starts today. Earlier days of this week are skipped.
            </p>
          )}
        </div>
      </div>

      <NewPlanForm
        week={week}
        defaults={{
          mealTypes: preferences.mealTypes,
          categories: preferences.categories,
          appliances: preferences.appliances,
          servings: String(preferences.servings),
        }}
      />
    </>
  );
}

function NewPlanSkeleton() {
  return (
    <div className="grid gap-6">
      <Skeleton className="h-14 w-2/3" />
      <Skeleton className="h-96 rounded-xl" />
      <Skeleton className="h-44 rounded-xl" />
    </div>
  );
}

export default function NewPlanPage({ searchParams }: NewPlanProps) {
  return (
    <main className="mx-auto grid w-full max-w-4xl gap-8 px-6 pb-6">
      <Suspense fallback={<NewPlanSkeleton />}>
        <NewPlan searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
