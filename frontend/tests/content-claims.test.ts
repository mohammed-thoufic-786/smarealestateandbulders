import { describe, expect, it } from "vitest";
import { TESTIMONIALS } from "@/lib/data/site-content";
import {
  DISTRICTS_COVERED,
  LOCATIONS_SERVED,
  PROJECTS_PUBLISHED,
} from "@/lib/data/site-metrics";

describe("homepage claims", () => {
  it("uses counts derived from published location data", () => {
    expect(PROJECTS_PUBLISHED).toBe(4);
    expect(LOCATIONS_SERVED).toBe(9);
    expect(DISTRICTS_COVERED).toBe(6);
  });

  it("does not publish unsourced testimonials", () => {
    expect(TESTIMONIALS).toEqual([]);
  });
});
