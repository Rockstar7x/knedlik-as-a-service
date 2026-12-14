import { z } from 'zod';

import { preferencesSchema } from './preferences';

export const MAX_NOTE_LENGTH = 500;

export const newPlanSchema = preferencesSchema
	.pick({
		mealTypes: true,
		categories: true,
		appliances: true,
		servings: true
	})
	.extend({
		week: z.iso.date({ error: 'Enter a valid week.' }),
		note: z
			.string()
			.trim()
			.max(
				MAX_NOTE_LENGTH,
				`Note must be at most ${MAX_NOTE_LENGTH} characters.`
			)
			.transform(value => value || null)
	});

export type NewPlanInput = z.infer<typeof newPlanSchema>;
export type NewPlanValues = z.input<typeof newPlanSchema>;
