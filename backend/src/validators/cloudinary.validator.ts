import { z } from "zod";

const safePublicId = z
  .string()
  .trim()
  .min(1)
  .max(220)
  .regex(/^[A-Za-z0-9/_-]+$/)
  .refine((value) => !value.split("/").some((segment) => segment === "." || segment === ".."), {
    message: "must not contain path traversal segments",
  });

export const signUploadSchema = z
  .object({
    fileName: z.string().trim().min(1).max(200),
    mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
    sizeBytes: z.number().int().positive().max(100_000_000),
    folder: safePublicId.optional(),
    publicId: z
      .string()
      .trim()
      .min(1)
      .max(160)
      .regex(/^[A-Za-z0-9_-]+$/)
      .optional(),
    overwrite: z.boolean().default(false),
  })
  .strict();

export const listUploadsQuerySchema = z
  .object({
    nextCursor: z.string().trim().max(500).regex(/^[A-Za-z0-9+/=_-]+$/).optional(),
    maxResults: z.coerce.number().int().min(1).max(500).default(50),
  })
  .strict();

export const deleteUploadSchema = z
  .object({
    publicId: safePublicId,
  })
  .strict();
