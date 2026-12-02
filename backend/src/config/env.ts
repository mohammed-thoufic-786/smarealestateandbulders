import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";
import { USER_ROLES } from "../constants/domain";

export const BACKEND_ENV_PATH = path.resolve(__dirname, "../../.env");

export function loadBackendEnv(envPath: string = BACKEND_ENV_PATH): void {
  dotenv.config({ path: envPath, override: false });
}

loadBackendEnv();

const mongoUriSchema = z
  .string()
  .min(1)
  .refine(
    (value) => value.startsWith("mongodb://") || value.startsWith("mongodb+srv://"),
    { message: "must be a MongoDB connection string" },
  );

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  FRONTEND_ORIGIN: z.string().url().default("http://localhost:3000"),
  REVALIDATE_URL: z.string().url().optional(),
  REVALIDATE_SECRET: z.string().min(32).optional(),
  SCHEDULER_SECRET: z.string().min(32).optional(),
  SESSION_SECRET: z.string().min(32).optional(),
  JWT_SECRET: z.string().min(32).optional(),
  SESSION_COOKIE_NAME: z.string().min(1).default("sma.admin.sid"),
  SESSION_TTL_SECONDS: z.coerce.number().int().min(60).max(2_592_000).default(86_400),
  CSRF_COOKIE_NAME: z.string().min(1).default("sma.csrf"),
  COOKIE_SECURE: z.enum(["true", "false"]).optional(),
  BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(16).default(12),
  AUTH_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900_000),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(5),
  MONGODB_URI: mongoUriSchema.optional(),
  MONGODB_DB_NAME: z.string().min(1).optional(),
  DB_MAX_POOL_SIZE: z.coerce.number().int().min(1).max(100).default(10),
  DB_MIN_POOL_SIZE: z.coerce.number().int().min(0).max(100).default(0),
  DB_SERVER_SELECTION_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(10000),
  DB_CONNECT_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(10000),
  DB_SOCKET_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(30000),
  DB_HEARTBEAT_FREQUENCY_MS: z.coerce.number().int().min(1000).max(60000).default(10000),
  DB_WAIT_QUEUE_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(5000),
  DB_HEALTH_TIMEOUT_MS: z.coerce.number().int().min(500).max(10000).default(2000),
  DB_RETRY_ATTEMPTS: z.coerce.number().int().min(0).max(10).default(3),
  DB_RETRY_DELAY_MS: z.coerce.number().int().min(100).max(60000).default(2000),
  DB_MAX_RETRY_WAIT_MS: z.coerce.number().int().min(1000).max(120000).default(30000),
  CLOUDINARY_CLOUD_NAME: z.string().min(1).optional(),
  CLOUDINARY_API_KEY: z.string().min(1).optional(),
  CLOUDINARY_API_SECRET: z.string().min(1).optional(),
  CLOUDINARY_UPLOAD_FOLDER: z.string().min(1).default("sma-real-estates"),
  CLOUDINARY_MAX_FILE_SIZE_BYTES: z.coerce.number().int().min(1024).max(100_000_000).default(10_485_760),
  CLOUDINARY_ALLOWED_FORMATS: z
    .string()
    .trim()
    .min(1)
    .default("jpg,jpeg,png,webp"),
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().min(1).optional(),
  ADMIN_EMAIL: z.string().email().optional(),
  BOOTSTRAP_ADMIN_NAME: z.string().min(2).optional(),
  BOOTSTRAP_ADMIN_EMAIL: z.string().email().optional(),
  BOOTSTRAP_ADMIN_PASSWORD: z.string().min(12).optional(),
  BOOTSTRAP_ADMIN_ROLE: z.enum(USER_ROLES).default("SUPER_ADMIN"),
  BOOTSTRAP_ADMIN_OVERWRITE: z.enum(["true", "false"]).default("false"),
  TRUST_PROXY: z.enum(["true", "false"]).default("false"),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(120),
  PUBLIC_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(600_000),
  PUBLIC_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(20),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const normalized = Object.fromEntries(
    Object.entries(source).map(([key, value]) => [key, value === "" ? undefined : value]),
  );
  const parsed = envSchema.safeParse(normalized);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "root"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  const env = parsed.data;
  if (env.DB_MIN_POOL_SIZE > env.DB_MAX_POOL_SIZE) {
    throw new Error("Invalid environment configuration: DB_MIN_POOL_SIZE cannot exceed DB_MAX_POOL_SIZE");
  }

  if (env.DB_WAIT_QUEUE_TIMEOUT_MS > env.DB_SOCKET_TIMEOUT_MS) {
    throw new Error(
      "Invalid environment configuration: DB_WAIT_QUEUE_TIMEOUT_MS cannot exceed DB_SOCKET_TIMEOUT_MS",
    );
  }

  if (env.REVALIDATE_URL && !env.REVALIDATE_SECRET) {
    throw new Error("Invalid environment configuration: REVALIDATE_SECRET is required with REVALIDATE_URL");
  }

  if (env.NODE_ENV === "production") {
    const missing: string[] = [];
    if (!env.SESSION_SECRET && !env.JWT_SECRET) missing.push("SESSION_SECRET or JWT_SECRET");
    if (!env.MONGODB_URI) missing.push("MONGODB_URI");
    if (!env.CLOUDINARY_CLOUD_NAME) missing.push("CLOUDINARY_CLOUD_NAME");
    if (!env.CLOUDINARY_API_KEY) missing.push("CLOUDINARY_API_KEY");
    if (!env.CLOUDINARY_API_SECRET) missing.push("CLOUDINARY_API_SECRET");
    if (!env.FRONTEND_ORIGIN.startsWith("https://")) missing.push("FRONTEND_ORIGIN");
    if (missing.length > 0) {
      throw new Error(`Missing required production environment configuration: ${missing.join(", ")}`);
    }
  }

  return env;
}

export function getEnv(): Env {
  return parseEnv();
}
