import { createHash } from "node:crypto";
import { getCloudinaryRuntimeConfig, validateImageUpload } from "../config/cloudinary";
import { ERROR_CODES, HTTP_STATUS } from "../constants/http";
import { AppError } from "../utils/app-error";
import { safeErrorMessage } from "../utils/redact";

export { isCloudinaryConfigured } from "../config/cloudinary";

type CloudinaryConfig = ReturnType<typeof getCloudinaryRuntimeConfig>;

export interface SignUploadInput {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  folder?: string;
  publicId?: string;
  overwrite: boolean;
}

export interface SignedUpload {
  signature: string;
  timestamp: number;
  folder: string;
  publicId: string;
  fullPublicId: string;
  overwrite: boolean;
  cloudName: string;
  apiKey: string;
  allowedFormats: string[];
  maxFileSizeBytes: number;
  uploadUrl: string;
}

export interface CloudinaryAsset {
  publicId: string;
  url: string;
  secureUrl: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
  createdAt: string;
  folder?: string;
}

export interface CloudinaryAssetList {
  items: CloudinaryAsset[];
  nextCursor?: string;
}

export interface CloudinaryDeleteResult {
  deleted: Record<string, string>;
  partial?: Record<string, string>;
}

function trimSlashes(value: string): string {
  return value.replace(/^\/+|\/+$/g, "");
}

function hasUnsafePathSegment(value: string): boolean {
  return value.split("/").some((segment) => segment === "." || segment === ".." || segment === "");
}

function normalizeFolder(config: CloudinaryConfig, requested?: string): string {
  const candidate = trimSlashes(requested ?? `${config.folder}/properties`);
  if (!candidate || hasUnsafePathSegment(candidate)) {
    throw new AppError("Invalid upload folder", HTTP_STATUS.BAD_REQUEST, ERROR_CODES.BAD_REQUEST);
  }
  if (candidate !== config.folder && !candidate.startsWith(`${config.folder}/`)) {
    throw new AppError("Invalid upload folder", HTTP_STATUS.BAD_REQUEST, ERROR_CODES.BAD_REQUEST);
  }
  return candidate;
}

function sanitizePublicId(value: string): string {
  const cleaned = value
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 160);

  if (!cleaned) {
    throw new AppError("Invalid public ID", HTTP_STATUS.BAD_REQUEST, ERROR_CODES.BAD_REQUEST);
  }
  return cleaned;
}

function resolvePublicId(config: CloudinaryConfig, value: string): string {
  const cleaned = trimSlashes(value);
  if (!cleaned || hasUnsafePathSegment(cleaned)) {
    throw new AppError("Invalid public ID", HTTP_STATUS.BAD_REQUEST, ERROR_CODES.BAD_REQUEST);
  }
  if (cleaned === config.folder || cleaned.startsWith(`${config.folder}/`)) {
    return cleaned;
  }
  return `${config.folder}/${cleaned}`;
}

function signParams(params: Record<string, string>, secret: string): string {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1").update(`${payload}${secret}`).digest("hex");
}

export function createSignedUpload(input: SignUploadInput): SignedUpload {
  const config = getCloudinaryRuntimeConfig();
  validateImageUpload({ fileName: input.fileName, mimeType: input.mimeType, sizeBytes: input.sizeBytes });
  const folder = normalizeFolder(config, input.folder);
  const publicId = sanitizePublicId(input.publicId ?? input.fileName.replace(/\.[^.]+$/, ""));
  const timestamp = Math.floor(Date.now() / 1000);
  const overwrite = input.overwrite ? "true" : "false";
  const allowedFormats = config.allowedFormats.join(",");
  const signature = signParams(
    {
      allowed_formats: allowedFormats,
      folder,
      overwrite,
      public_id: publicId,
      timestamp: String(timestamp),
    },
    config.apiSecret,
  );
  const cloud = encodeURIComponent(config.cloudName);

  return {
    signature,
    timestamp,
    folder,
    publicId,
    fullPublicId: `${folder}/${publicId}`,
    overwrite: input.overwrite,
    cloudName: config.cloudName,
    apiKey: config.apiKey,
    allowedFormats: config.allowedFormats,
    maxFileSizeBytes: config.maxFileSizeBytes,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloud}/image/upload`,
  };
}

async function requestCloudinary(
  config: CloudinaryConfig,
  url: string,
  init: RequestInit,
): Promise<Response> {
  const auth = Buffer.from(`${config.apiKey}:${config.apiSecret}`).toString("base64");
  let response: Response;

  try {
    response = await fetch(url, {
      ...init,
      headers: {
        Authorization: `Basic ${auth}`,
        ...init.headers,
      },
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    throw new AppError(
      `Cloudinary request failed: ${safeErrorMessage(error)}`,
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      ERROR_CODES.SERVICE_UNAVAILABLE,
    );
  }

  if (!response.ok) {
    throw new AppError(
      `Cloudinary request failed with status ${response.status}`,
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      ERROR_CODES.SERVICE_UNAVAILABLE,
    );
  }
  return response;
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  const data: unknown = await response.json().catch(() => null);
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new AppError(
      "Cloudinary returned an invalid response",
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      ERROR_CODES.SERVICE_UNAVAILABLE,
    );
  }
  return data as Record<string, unknown>;
}

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as Record<string, unknown>;
}

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function numberValue(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return 0;
}

function stringRecord(value: unknown): Record<string, string> {
  return Object.fromEntries(
    Object.entries(asRecord(value)).map(([key, item]) => [key, stringValue(item)]),
  );
}

export async function listCloudinaryAssets(input: {
  nextCursor?: string;
  maxResults: number;
}): Promise<CloudinaryAssetList> {
  const config = getCloudinaryRuntimeConfig();
  const params = new URLSearchParams({
    prefix: `${config.folder}/`,
    max_results: String(input.maxResults),
    type: "upload",
  });
  if (input.nextCursor) params.set("next_cursor", input.nextCursor);
  const cloud = encodeURIComponent(config.cloudName);
  const response = await requestCloudinary(
    config,
    `https://api.cloudinary.com/v1_1/${cloud}/resources/image?${params.toString()}`,
    { method: "GET" },
  );
  const data = await readJson(response);
  const resources = Array.isArray(data.resources) ? data.resources : [];
  const items = resources.flatMap((resource): CloudinaryAsset[] => {
    const record = asRecord(resource);
    const publicId = stringValue(record.public_id);
    if (!publicId) return [];
    const secureUrl = stringValue(record.secure_url);
    const folder = stringValue(record.folder);
    return [
      {
        publicId,
        url: stringValue(record.url) || secureUrl,
        secureUrl,
        width: numberValue(record.width),
        height: numberValue(record.height),
        format: stringValue(record.format),
        bytes: numberValue(record.bytes),
        createdAt: stringValue(record.created_at),
        folder: folder || undefined,
      },
    ];
  });

  return { items, nextCursor: stringValue(data.next_cursor) || undefined };
}

export async function deleteCloudinaryAsset(publicId: string): Promise<CloudinaryDeleteResult> {
  const config = getCloudinaryRuntimeConfig();
  const resolved = resolvePublicId(config, publicId);
  const params = new URLSearchParams();
  params.append("public_ids[]", resolved);
  const cloud = encodeURIComponent(config.cloudName);
  const response = await requestCloudinary(
    config,
    `https://api.cloudinary.com/v1_1/${cloud}/resources/image/upload`,
    {
      method: "DELETE",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    },
  );
  const data = await readJson(response);

  return {
    deleted: stringRecord(data.deleted),
    partial: "partial" in data ? stringRecord(data.partial) : undefined,
  };
}
