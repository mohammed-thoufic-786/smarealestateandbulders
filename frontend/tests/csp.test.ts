import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";

async function policyHeaders() {
  const groups = (await nextConfig.headers?.()) ?? [];
  const global = groups.find((group) => group.source === "/(.*)");
  return global?.headers ?? [];
}

describe("content security policy", () => {
  it("ships a report-only policy before enforcement", async () => {
    const headers = await policyHeaders();
    expect(headers.some((header) => header.key === "Content-Security-Policy")).toBe(false);

    const policy = headers.find(
      (header) => header.key === "Content-Security-Policy-Report-Only",
    )?.value;
    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("object-src 'none'");
    expect(policy).toContain("frame-ancestors 'self'");
  });

  it("allows the configured analytics, maps and image hosts", async () => {
    const headers = await policyHeaders();
    const policy =
      headers.find((header) => header.key === "Content-Security-Policy-Report-Only")?.value ?? "";

    expect(policy).toContain("https://www.googletagmanager.com");
    expect(policy).toContain("https://www.clarity.ms");
    expect(policy).toContain("https://scripts.clarity.ms");
    expect(policy).toContain("https://connect.facebook.net");
    expect(policy).toContain("https://res.cloudinary.com");
    expect(policy).toContain("frame-src https://www.google.com https://maps.google.com");
  });
});
