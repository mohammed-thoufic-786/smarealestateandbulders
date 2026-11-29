import { v2 as cloudinary } from "cloudinary";
import { ERROR_CODES, HTTP_STATUS } from "../constants/http";
import { AppError } from "../utils/app-error";
import { getEnv } from "./env";

export interface CloudinaryRuntimeConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  folder: string;
  maxFileSizeBytes: number;
  allowedFormats: string[];
}

export interface ImageUploadMetadata {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

const MIME_TO_FORMAT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function hasCredentials(): boolean {
  const env = getEnv();
  return Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
}

if (hasCredentials()) {
  const env = getEnv();
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export { cloudinary };

export function isCloudinaryConfigured(): boolean {
  return hasCredentials();
}

export function getCloudinaryRuntimeConfig(): CloudinaryRuntimeConfig {
  const env = getEnv();
  if (!hasCredentials()) {
    throw new AppError(
      "Cloudinary is not configured",
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      ERROR_CODES.SERVICE_UNAVAILABLE,
    );
  }

  return {
    cloudName: env.CLOUDINARY_CLOUD_NAME as string,
    apiKey: env.CLOUDINARY_API_KEY as string,
    apiSecret: env.CLOUDINARY_API_SECRET as string,
    folder: env.CLOUDINARY_UPLOAD_FOLDER.replace(/^\/+|\/+$/g, ""),
    maxFileSizeBytes: env.CLOUDINARY_MAX_FILE_SIZE_BYTES,
    allowedFormats: env.CLOUDINARY_ALLOWED_FORMATS.split(",")
      .map((format) => format.trim().toLowerCase())
      .filter(Boolean),
  };
}

export function validateImageUpload(input: ImageUploadMetadata): string {
  const config = getCloudinaryRuntimeConfig();
  const mimeFormat = MIME_TO_FORMAT[input.mimeType.toLowerCase()];
  const extension = input.fileName.includes(".")
    ? input.fileName.split(".").pop()?.toLowerCase() ?? ""
    : "";

  if (!mimeFormat || !config.allowedFormats.includes(mimeFormat)) {
    throw new AppError(
      "Unsupported image type",
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.VALIDATION_ERROR,
    );
  }
  if (!extension || !config.allowedFormats.includes(extension)) {
    throw new AppError(
      "Unsupported image extension",
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.VALIDATION_ERROR,
    );
  }
  if (!Number.isFinite(input.sizeBytes) || input.sizeBytes <= 0 || input.sizeBytes > config.maxFileSizeBytes) {
    throw new AppError(
      "Image exceeds the maximum allowed size",
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.VALIDATION_ERROR,
    );
  }

  return mimeFormat;
}
