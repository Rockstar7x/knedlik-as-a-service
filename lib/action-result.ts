// Errors are returned, not thrown: Next.js hides thrown messages in production.
export type ActionResult<T = object> =
	| { error: string }
	| ({ error?: undefined } & T);

export function unwrap<T>(result: ActionResult<T>): T {
	if (result.error !== undefined) {
		throw new Error(result.error);
	}
	return result;
}
