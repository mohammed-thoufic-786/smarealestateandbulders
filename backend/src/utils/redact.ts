const SENSITIVE_KEY_PATTERN =
  /(password|passwd|secret|token|authorization|cookie|session|apikey|api_key|privatekey|private_key|credential)/i;
const MONGO_URI_CREDENTIALS_PATTERN = /mongodb(\+srv)?:\/\/[^:@\s]+:[^@\s]+@/gi;
const BEARER_TOKEN_PATTERN = /Bearer\s+\S+/gi;

export function redactConnectionString(value: string): string {
  return value.replace(MONGO_URI_CREDENTIALS_PATTERN, "mongodb$1://[REDACTED]@");
}

export function redactSensitiveData(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => redactSensitiveData(item));
  }

  if (value instanceof Date) {
    return value;
  }

  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).map(([key, item]) => [
      key,
      SENSITIVE_KEY_PATTERN.test(key) ? "[REDACTED]" : redactSensitiveData(item),
    ]);
    return Object.fromEntries(entries);
  }

  if (typeof value === "string") {
    return redactConnectionString(value).replace(BEARER_TOKEN_PATTERN, "Bearer [REDACTED]");
  }

  return value;
}

export function safeErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "Unknown error";
  return redactConnectionString(message).replace(BEARER_TOKEN_PATTERN, "Bearer [REDACTED]");
}
