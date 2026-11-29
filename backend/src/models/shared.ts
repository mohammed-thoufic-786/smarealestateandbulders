const SENSITIVE_OUTPUT_KEYS = [
  "password",
  "passwordHash",
  "currentPassword",
  "newPassword",
  "token",
  "accessToken",
  "refreshToken",
  "resetToken",
  "session",
  "csrfToken",
  "__v",
];

export function sanitizeJsonOutput(
  _document: unknown,
  transformed: Record<string, unknown>,
): Record<string, unknown> {
  for (const key of SENSITIVE_OUTPUT_KEYS) {
    delete transformed[key];
  }
  return transformed;
}
