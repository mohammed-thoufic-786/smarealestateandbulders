import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createLead, listLeads, updateLeadStatus } from "@/lib/data/repository";
import type { Property } from "@/lib/types";

const file = path.join(process.cwd(), "data", "enquiries.json");
const original = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;

const kurunji = {
  _id: "507f1f77bcf86cd799439011",
  slug: "kurunji-garden",
  title: "KURUNJI GARDEN",
} as Property;

const kmb = {
  _id: "507f1f77bcf86cd799439012",
  slug: "kmb-garden",
  title: "K.M.B GARDEN",
} as Property;

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      jsonResponse({
        success: true,
        data: { items: [kurunji, kmb] },
        pagination: { total: 2, page: 1, limit: 100, totalPages: 1 },
      }),
    ),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  if (original === null) {
    if (fs.existsSync(file)) fs.unlinkSync(file);
  } else {
    fs.writeFileSync(file, original, "utf8");
  }
});

describe("enquiry persistence", () => {
  it("saves an enquiry with the canonical property association", async () => {
    const lead = await createLead({
      name: "Verification Buyer",
      phone: "+91 90000 11111",
      email: "verify@example.com",
      requirements: "Interested in plot availability",
      source: "website_enquiry",
      propertyId: kurunji._id,
      propertyTitle: kurunji.title,
      propertySlug: kurunji.slug,
    });

    expect(lead._id).toMatch(/^enq-/);
    expect(lead.status).toBe("new");
    expect(lead.property).toEqual({
      _id: kurunji._id,
      title: kurunji.title,
      slug: kurunji.slug,
    });

    const stored = JSON.parse(fs.readFileSync(file, "utf8")) as typeof lead[];
    expect(stored.some((item) => item._id === lead._id)).toBe(true);
    expect(stored.find((item) => item._id === lead._id)?.property?.title).toBe("KURUNJI GARDEN");
  });

  it("never associates an enquiry with a different official property", async () => {
    const lead = await createLead({
      name: "Verification Buyer",
      phone: "+91 90000 22222",
      source: "website_enquiry",
      propertyId: kmb._id,
      propertyTitle: "KURUNJI GARDEN",
      propertySlug: "kurunji-garden",
    });

    expect(lead.property?.title).toBe("K.M.B GARDEN");
    expect(lead.property?._id).toBe(kmb._id);
  });

  it("updates and persists enquiry status", async () => {
    const lead = await createLead({
      name: "Verification Buyer",
      phone: "+91 90000 33333",
      source: "website_enquiry",
      propertyId: kmb._id,
    });
    const updated = await updateLeadStatus(lead._id, "contacted");
    expect(updated?.status).toBe("contacted");

    const stored = JSON.parse(fs.readFileSync(file, "utf8")) as typeof lead[];
    expect(stored.find((item) => item._id === lead._id)?.status).toBe("contacted");
    expect((await listLeads()).some((item) => item._id === lead._id)).toBe(true);
  });
});
