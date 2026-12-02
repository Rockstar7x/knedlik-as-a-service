import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getMyPreferences } from "@/lib/data/preferences";
import { formatDay, formatWeek, getPlanDates, isPlannableWeek } from "@/lib/week";
import { MEAL_TYPE_LABELS } from "@/lib/labels";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getMyMealPlans } from "@/lib/data/meal-plans";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "New Plan",
};

type NewPlanProps = PageProps<"/plans/new">;

async function NewPlan({ searchParams }: { searchParams: NewPlanProps["searchParams"] }) {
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
              {formatWeek(week)}
            </p>
          </div>
        </div>

      <section className="grid gap-2">
        <h2 className="text-lg font-semibold">Days to plan</h2>
        <ul className="divide-y">
          {getPlanDates(week, new Date()).map((date) => (
            <li key={date} className="py-2.5">
              {formatDay(date)}
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-2">
        <h2 className="text-lg font-semibold">Your preferences</h2>
        <p className="text-sm text-muted-foreground">
          {preferences.mealTypes
            .map((mealType) => MEAL_TYPE_LABELS[mealType])
            .join(", ")}{" "}
          · {preferences.servings}{" "}
          {preferences.servings === 1 ? "serving" : "servings"}
        </p>
      </section>
    </>
  );
}

function NewPlanSkeleton() {
  return (
    <div className="grid gap-6">
      <Skeleton className="h-14 w-2/3" />
      <Skeleton className="h-96 rounded-xl" />
      <Skeleton className="h-64 rounded-xl" />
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
