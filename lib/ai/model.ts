import "server-only";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import {
  APICallError,
  NoObjectGeneratedError,
  NoOutputGeneratedError,
  Output,
  RetryError,
  streamText,
} from "ai";
import { z } from "zod";
import { AiError } from "@/lib/ai/errors";
import { SYSTEM_PROMPT } from "@/lib/ai/prompts";

// =============================================================================
// The connection to the model: configuration, timeouts and error mapping.
// Everything provider-specific lives here, so switching providers means
// changing only this file.
// =============================================================================

const DEFAULT_MODELS = [
  "gemini-3.5-flash",
  "gemini-3.8-flash",
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash",
];

const STALL_MS = 20_000;

const FALLBACK_STATUSES = new Set([429, 500, 502, 503, 504]);

const aiEnvSchema = z.object({
  GOOGLE_GENERATIVE_AI_API_KEY: z.string().min(1).optional(),
  AI_MODEL: z
    .string()
    .min(1)
    .default(DEFAULT_MODELS.join(","))
    .transform((value) =>
      value
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean),
    ),
  AI_MOCK: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
  AI_DEBUG: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
});

type AiEnv = z.infer<typeof aiEnvSchema>;

let cachedEnv: AiEnv | undefined;

function aiEnv(): AiEnv {
  cachedEnv ??= aiEnvSchema.parse({
    GOOGLE_GENERATIVE_AI_API_KEY:
      process.env.GOOGLE_GENERATIVE_AI_API_KEY || undefined,
    AI_MODEL: process.env.AI_MODEL || undefined,
    AI_MOCK: process.env.AI_MOCK || undefined,
    AI_DEBUG: process.env.AI_DEBUG || undefined,
  });
  return cachedEnv;
}

export function shouldUseMock(): boolean {
  const env = aiEnv();
  if (env.AI_MOCK) return true;
  if (env.GOOGLE_GENERATIVE_AI_API_KEY) return false;
  if (process.env.NODE_ENV !== "production") {
    console.warn(
      "[ai] GOOGLE_GENERATIVE_AI_API_KEY is not set, returning mock data.",
    );
    return true;
  }
  throw new AiError(
    "PROVIDER_ERROR",
    "AI is not configured: GOOGLE_GENERATIVE_AI_API_KEY is missing.",
  );
}

type CallOptions<T> = {
  schema: z.ZodType<T>;
  prompt: string;
  timeoutMs: number;
  maxOutputTokens: number;
};

export async function callModel<T>({
  schema,
  prompt,
  timeoutMs,
  maxOutputTokens,
}: CallOptions<T>): Promise<T> {
  const env = aiEnv();
  const google = createGoogleGenerativeAI({
    apiKey: env.GOOGLE_GENERATIVE_AI_API_KEY,
    fetch: env.AI_DEBUG ? loggingFetch : undefined,
  });

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    for (const [index, modelId] of env.AI_MODEL.entries()) {
      const isLast = index === env.AI_MODEL.length - 1;

      const attempt = new AbortController();
      let stalled = false;
      let stallTimer: ReturnType<typeof setTimeout> | undefined;
      const restartStallTimer = () => {
        if (isLast) return;
        clearTimeout(stallTimer);
        stallTimer = setTimeout(() => {
          stalled = true;
          attempt.abort();
        }, STALL_MS);
      };

      try {
        let streamError: unknown;
        const result = streamText({
          model: google(modelId),
          system: SYSTEM_PROMPT,
          prompt,
          output: Output.object({ schema }),
          maxOutputTokens,
          maxRetries: isLast ? 2 : 0,
          abortSignal: AbortSignal.any([controller.signal, attempt.signal]),
          providerOptions: { google: thinkingOptions(modelId) },
          onError: ({ error }) => {
            streamError ??= error;
          },
        });

        restartStallTimer();
        for await (const part of result.stream) {
          if (part.type === "text-delta" || part.type === "reasoning-delta") {
            restartStallTimer();
          }
        }
        clearTimeout(stallTimer);

        if (stalled) throw new StalledError();
        if (streamError) throw streamError;
        return (await result.output) as T;
      } catch (error) {
        if (timedOut) throw error;
        const next = isLast ? "giving up" : `trying ${env.AI_MODEL[index + 1]}`;
        if (stalled) {
          console.warn(
            `[ai] ${modelId} stalled for ${STALL_MS / 1000} s, ${next}.`,
          );
          if (isLast) throw error;
          continue;
        }
        console.warn(
          `[ai] ${modelId} failed (${describeError(error)}), ${next}.`,
        );
        if (isLast || !shouldFallBack(error)) throw error;
      } finally {
        clearTimeout(stallTimer);
      }
    }
    throw new Error("AI_MODEL contains no model.");
  } catch (error) {
    throw toAiError(error, timedOut);
  } finally {
    clearTimeout(timer);
  }
}

class StalledError extends Error {}

const loggingFetch: typeof fetch = async (input, init) => {
  const url = String(input instanceof Request ? input.url : input);
  const model = url.match(/models\/([^:/?]+)/)?.[1] ?? url;
  const start = Date.now();
  console.log(`[ai] -> ${model}`);
  try {
    const response = await fetch(input, init);
    console.log(
      `[ai] <- ${model} HTTP ${response.status} after ${Date.now() - start} ms`,
    );
    return response;
  } catch (error) {
    console.log(
      `[ai] <- ${model} failed after ${Date.now() - start} ms: ${(error as Error).message}`,
    );
    throw error;
  }
};

function thinkingOptions(modelId: string) {
  return modelId.startsWith("gemini-2")
    ? { thinkingConfig: { thinkingBudget: 0 } }
    : { thinkingConfig: { thinkingLevel: "low" as const } };
}

function apiCallErrorOf(error: unknown) {
  const cause = RetryError.isInstance(error) ? error.lastError : error;
  return APICallError.isInstance(cause) ? cause : undefined;
}

function describeError(error: unknown): string {
  const apiError = apiCallErrorOf(error);
  if (!apiError) {
    return error instanceof Error ? error.message : String(error);
  }
  let message = apiError.message;
  try {
    const body = JSON.parse(apiError.responseBody ?? "") as {
      error?: { message?: string };
    };
    message = body.error?.message ?? message;
  } catch {
  }
  return `${apiError.statusCode ?? "no status"}: ${message.slice(0, 300)}`;
}

function shouldFallBack(error: unknown): boolean {
  const status = apiCallErrorOf(error)?.statusCode;
  return status !== undefined && FALLBACK_STATUSES.has(status);
}

function toAiError(error: unknown, timedOut: boolean): AiError {
  if (error instanceof AiError) return error;
  if (timedOut) {
    return new AiError("TIMEOUT", "The AI did not answer in time.", {
      cause: error,
    });
  }

  const cause = RetryError.isInstance(error) ? error.lastError : error;
  if (
    NoObjectGeneratedError.isInstance(cause) ||
    NoOutputGeneratedError.isInstance(cause)
  ) {
    return new AiError("INVALID_OUTPUT", "The AI returned invalid data.", {
      cause: error,
    });
  }
  if (APICallError.isInstance(cause)) {
    return new AiError(
      "PROVIDER_ERROR",
      `The AI provider failed (${cause.statusCode ?? "no status"}): ${cause.message}`,
      { cause: error },
    );
  }
  return new AiError("PROVIDER_ERROR", "The AI request failed.", {
    cause: error,
  });
}
