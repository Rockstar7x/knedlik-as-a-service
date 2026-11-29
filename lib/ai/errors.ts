export type AiErrorCode =
  | "TIMEOUT"
  | "INVALID_OUTPUT"
  | "PROVIDER_ERROR";

export class AiError extends Error {
  constructor(
    readonly code: AiErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "AiError";
  }
}

export function aiErrorMessage(code: AiErrorCode): string {
  switch (code) {
    case "TIMEOUT":
      return "The AI took too long to answer. Please try again.";
    case "INVALID_OUTPUT":
      return "The AI returned an unusable answer. Please try again.";
    case "PROVIDER_ERROR":
      return "The AI service is not available right now. Please try again later.";
  }
}
