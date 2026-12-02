import { ClockIcon, InfoIcon, UsersIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MacroBar } from "@/components/macro-bar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getMyMealPlan } from "@/lib/data/meal-plans";
import { getMyMeal } from "@/lib/data/meals";
import { CATEGORY_LABELS, MEAL_TYPE_LABELS } from "@/lib/labels";
import { formatQuantity } from "@/lib/meals";
import { formatDay, isPlannableWeek } from "@/lib/week";
import { ReplaceMeal } from "./replace-meal";

type RecipePageProps = PageProps<"/plans/[id]/meals/[mealId]">;

export const maxDuration = 150;

export async function generateMetadata({
  params,
}: RecipePageProps): Promise<Metadata> {
  const { id, mealId } = await params;
  const meal = await getMyMeal(id, mealId);
  return { title: meal?.name ?? "Recipe" };
}

async function Recipe({ params }: { params: RecipePageProps["params"] }) {
  const { id, mealId } = await params;
  const [meal, plan] = await Promise.all([
    getMyMeal(id, mealId),
    getMyMealPlan(id),
  ]);

  if (!meal || !plan) {
    notFound();
  }

  const canReplace = isPlannableWeek(plan.weekStart, new Date());

  return (
    <>
      <div className="grid justify-items-start gap-3">
        <Link
          href={`/plans/${id}`}
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          ← Back to plan
        </Link>
        <Badge variant="secondary">{CATEGORY_LABELS[meal.category]}</Badge>
        <h1 className="text-2xl font-semibold">{meal.name}</h1>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span>
            {MEAL_TYPE_LABELS[meal.mealType]} · {formatDay(meal.date)}
          </span>
          <span className="flex items-center gap-1.5">
            <ClockIcon className="size-4" />
            {meal.preparationTime} min
          </span>
          <span className="flex items-center gap-1.5">
            <UsersIcon className="size-4" />
            {meal.servings} {meal.servings === 1 ? "serving" : "servings"}
          </span>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Nutrition per serving</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <p className="text-3xl font-semibold text-primary">
            ≈ {meal.kcal} kcal
          </p>
          <MacroBar protein={meal.protein} carbs={meal.carbs} fat={meal.fat} />
          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <InfoIcon className="mt-px size-3.5 shrink-0" />
            Approximate values estimated by AI for one serving. They are not
            exact nutritional data.
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-8 md:grid-cols-[2fr_3fr]">
        <section className="grid content-start gap-2">
          <h2 className="text-lg font-semibold">Ingredients</h2>
          <p className="text-sm text-muted-foreground">
            For {meal.servings} {meal.servings === 1 ? "serving" : "servings"}
          </p>
          <ul className="divide-y">
            {meal.ingredients.map((ingredient) => (
              <li
                key={ingredient.id}
                className="flex items-center justify-between gap-4 py-2.5"
              >
                <span className="min-w-0 break-words">{ingredient.name}</span>
                <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                  {formatQuantity(ingredient.quantity, ingredient.unit)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="grid content-start gap-4">
          <h2 className="text-lg font-semibold">Steps</h2>
          <ol className="grid gap-4">
            {meal.steps.map((step, index) => (
              <li key={index} className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-medium text-secondary-foreground">
                  {index + 1}
                </span>
                <p className="pt-0.5 leading-relaxed">{step}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {canReplace && <ReplaceMeal planId={id} mealId={mealId} />}
    </>
  );
}

function RecipeSkeleton() {
  return (
    <>
      <div className="grid gap-3">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-48" />
      </div>
      <Skeleton className="h-44 rounded-xl" />
    </>
  );
}

export default function RecipePage({ params }: RecipePageProps) {
  return (
    <main className="mx-auto grid w-full max-w-4xl gap-8 px-6 pb-6">
      <Suspense fallback={<RecipeSkeleton />}>
        <Recipe params={params} />
      </Suspense>
    </main>
  );
}
