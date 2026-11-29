import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    globals: true,
    clearMocks: true,
    env: {
      NODE_ENV: "test",
      LOG_LEVEL: "silent",
      FRONTEND_ORIGIN: "http://localhost:3000",
      TRUST_PROXY: "false",
    },
  },
});
