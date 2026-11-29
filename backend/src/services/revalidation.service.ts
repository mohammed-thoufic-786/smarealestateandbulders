import { getEnv } from "../config/env";
import { logger } from "../config/logger";
import { safeErrorMessage } from "../utils/redact";

export async function notifyPropertyRevalidation(slug?: string): Promise<void> {
  const env = getEnv();
  if (!env.REVALIDATE_URL || !env.REVALIDATE_SECRET) return;

  try {
    const response = await globalThis.fetch(`${env.REVALIDATE_URL}/api/internal/revalidate`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-revalidation-secret": env.REVALIDATE_SECRET,
      },
      body: JSON.stringify({ slug }),
      signal: AbortSignal.timeout(2000),
      cache: "no-store",
    });

    if (!response.ok) {
      logger.warn(
        { statusCode: response.status },
        "Property cache revalidation returned a non-success status",
      );
    }
  } catch (error) {
    logger.warn(
      { errorMessage: safeErrorMessage(error) },
      "Property cache revalidation failed",
    );
  }
}
