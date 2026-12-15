import {
	type LucideIcon,
	ShoppingBasketIcon,
	SlidersHorizontalIcon,
	SparklesIcon
} from 'lucide-react';

type Step = {
	icon: LucideIcon;
	title: string;
	text: string;
};

const STEPS: Step[] = [
	{
		icon: SlidersHorizontalIcon,
		title: 'Tell us how you cook',
		text: 'Pick the meals you plan, your favourite categories, the appliances you have and how many people you cook for.'
	},
	{
		icon: SparklesIcon,
		title: 'AI plans your week',
		text: 'Recipes for every day with ingredients, steps, prep time and approximate kcal and macros. Add a note like “use up the zucchini”.'
	},
	{
		icon: ShoppingBasketIcon,
		title: 'Shop with one list',
		text: 'Ingredients from the whole week, merged and summed up. Tick off what you have, swap a meal you do not fancy.'
	}
];

export function HowItWorks() {
	return (
		<section aria-labelledby="how-it-works" className="grid gap-6">
			<div className="grid gap-1">
				<h2 id="how-it-works" className="text-2xl font-semibold tracking-tight">
					How it works
				</h2>
				<p className="text-muted-foreground">
					From an empty fridge to a planned week in about a minute.
				</p>
			</div>
			<ol className="grid gap-4 sm:grid-cols-3">
				{STEPS.map((step, index) => (
					<li
						key={step.title}
						className="relative grid content-start gap-3 rounded-xl bg-card p-5 ring-1 ring-foreground/10"
					>
						<div className="flex items-center justify-between">
							<span className="flex size-10 items-center justify-center rounded-full bg-accent text-accent-foreground">
								<step.icon className="size-5" aria-hidden />
							</span>
							<span
								className="font-mono text-3xl font-semibold text-primary/20"
								aria-hidden
							>
								{index + 1}
							</span>
						</div>
						<h3 className="font-medium">{step.title}</h3>
						<p className="text-sm text-muted-foreground">{step.text}</p>
					</li>
				))}
			</ol>
		</section>
	);
}
