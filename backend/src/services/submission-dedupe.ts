import { createHash } from "node:crypto";

export function buildSubmissionDedupeKey(
  prefix: string,
  bucketMs: number,
  values: Array<string | undefined | null>,
): string {
  const bucket = Math.floor(Date.now() / bucketMs);
  const normalized = values.map((value) => (value ?? "").trim().toLowerCase()).join("|");
  const digest = createHash("sha256").update(normalized).digest("hex").slice(0, 32);
  return `${prefix}:${bucket}:${digest}`;
}

export function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === 11000
  );
}
