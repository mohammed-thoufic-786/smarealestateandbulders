import { getEnv } from "../config/env";
import { logger } from "../config/logger";
import { safeErrorMessage } from "../utils/redact";

type RevalidationType = "property" | "blog";

interface RevalidationResult {
  attempted: boolean;
  ok: boolean;
  attempts: number;
}

function delay(milliseconds: number): Promise<void> {
  return milliseconds > 0 ? new Promise((resolve) => setTimeout(resolve, milliseconds)) : Promise.resolve();
}

async function notifyRevalidation(
  type: RevalidationType,
  slug?: string,
  attempts = 1,
  retryDelayMs = 250,
): Promise<RevalidationResult> {
  const env = getEnv();
  if (!env.REVALIDATE_URL || !env.REVALIDATE_SECRET) {
    return { attempted: false, ok: false, attempts: 0 };
  }

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await globalThis.fetch(`${env.REVALIDATE_URL}/api/internal/revalidate`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-revalidation-secret": env.REVALIDATE_SECRET,
        },
        body: JSON.stringify({ type, slug }),
        signal: AbortSignal.timeout(2000),
        cache: "no-store",
      });

      if (response.ok) return { attempted: true, ok: true, attempts: attempt };

      logger.warn(
        { statusCode: response.status, type, attempt },
        "Cache revalidation returned a non-success status",
      );
    } catch (error) {
      logger.warn(
        { errorMessage: safeErrorMessage(error), type, attempt },
        "Cache revalidation failed",
      );
    }

    if (attempt < attempts) await delay(retryDelayMs);
  }

  return { attempted: true, ok: false, attempts };
}

export async function notifyPropertyRevalidation(slug?: string): Promise<void> {
  await notifyRevalidation("property", slug);
}

export async function notifyBlogRevalidation(slug?: string): Promise<void> {
  await notifyRevalidation("blog", slug);
}

export async function notifyBlogRevalidationWithRetry(
  slug: string,
  attempts = 3,
  retryDelayMs = 250,
): Promise<boolean> {
  const result = await notifyRevalidation("blog", slug, attempts, retryDelayMs);
  return !result.attempted || result.ok;
}
