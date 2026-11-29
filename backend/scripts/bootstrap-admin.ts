import "../src/config/env";
import { connectDatabase, disconnectDatabase, ensureDatabaseIndexes } from "../src/config/database";
import { getEnv } from "../src/config/env";
import { logger } from "../src/config/logger";
import { UserModel } from "../src/models";
import { hashPassword } from "../src/services/password.service";
import { safeErrorMessage } from "../src/utils/redact";

async function main(): Promise<void> {
  const env = getEnv();
  const name = env.BOOTSTRAP_ADMIN_NAME;
  const email = env.BOOTSTRAP_ADMIN_EMAIL;
  const password = env.BOOTSTRAP_ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error(
      "BOOTSTRAP_ADMIN_NAME, BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD are required",
    );
  }

  const connection = await connectDatabase();
  if (!connection) {
    throw new Error("MONGODB_URI is required to bootstrap an admin");
  }

  await ensureDatabaseIndexes();

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await UserModel.findOne({ email: normalizedEmail }).exec();

  if (existing && env.BOOTSTRAP_ADMIN_OVERWRITE !== "true") {
    throw new Error("Admin already exists; set BOOTSTRAP_ADMIN_OVERWRITE=true to reset credentials");
  }

  const passwordHash = await hashPassword(password);

  if (existing) {
    existing.name = name;
    existing.email = normalizedEmail;
    existing.passwordHash = passwordHash;
    existing.role = env.BOOTSTRAP_ADMIN_ROLE;
    existing.isActive = true;
    await existing.save();
    logger.info({ email: normalizedEmail, role: env.BOOTSTRAP_ADMIN_ROLE }, "Bootstrap admin updated");
    return;
  }

  await UserModel.create({
    name,
    email: normalizedEmail,
    passwordHash,
    role: env.BOOTSTRAP_ADMIN_ROLE,
    isActive: true,
  });
  logger.info({ email: normalizedEmail, role: env.BOOTSTRAP_ADMIN_ROLE }, "Bootstrap admin created");
}

void main()
  .catch((error: unknown) => {
    logger.fatal({ errorMessage: safeErrorMessage(error) }, "Admin bootstrap failed");
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await disconnectDatabase();
    } catch (error) {
      logger.warn({ errorMessage: safeErrorMessage(error) }, "Admin bootstrap database close failed");
      process.exitCode = 1;
    }
  });
