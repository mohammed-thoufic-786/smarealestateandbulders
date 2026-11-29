import type {
  Property,
  PropertyQuery,
  Paginated,
  Lead,
  SiteVisit,
  Testimonial,
} from "../types";
import { TESTIMONIALS } from "./site-content";
import { readStored, writeStored } from "./lead-store";
import { fetchAllPublicProperties, fetchPublicProperties, fetchPublicProperty } from "../public-data";

/* -------------------------------------------------------------------------- */
/*  Runtime store: the official properties plus persisted enquiries           */
/* -------------------------------------------------------------------------- */

interface Store {
  leads: Lead[];
  siteVisits: SiteVisit[];
}
declare global {
  var _estateStore: Store | undefined;
}
const store: Store = global._estateStore ?? {
  leads: readStored<Lead>("enquiries"),
  siteVisits: readStored<SiteVisit>("site-visits"),
};
global._estateStore = store;

const uid = () => `enq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

async function propertyRef(input: {
  propertyId?: string | null;
  propertyTitle?: string | null;
  propertySlug?: string | null;
}): Promise<{ _id: string; title: string; slug: string } | null> {
  const reference = input.propertyId?.trim() || input.propertySlug?.trim();
  if (!reference) return null;

  const properties = (await fetchAllPublicProperties()) ?? [];
  const exact = properties.find((item) => item._id === reference || item.slug === reference);
  const fallback = properties.find((item) => item.slug === input.propertySlug);
  const property = exact ?? fallback;
  if (!property) return null;
  return { _id: property._id, title: property.title, slug: property.slug };
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 70);
}

export async function listProperties(q: PropertyQuery = {}): Promise<Paginated<Property>> {
  const page = Math.max(1, q.page ?? 1);
  const limit = Math.min(48, Math.max(1, q.limit ?? 9));
  const backend = await fetchPublicProperties({ ...q, page, limit });

  if (backend) return backend;
  return { items: [], total: 0, page, limit, pages: 1 };
}

export async function getPropertyBySlug(slug: string): Promise<Property | null> {
  return (await fetchPublicProperty(slug)) ?? null;
}

export async function getPropertyById(id: string): Promise<Property | null> {
  const properties = (await fetchAllPublicProperties()) ?? [];
  return properties.find((item) => item._id === id || item.slug === id) ?? null;
}

export async function getPropertiesByIds(ids: string[]): Promise<Property[]> {
  const properties = (await fetchAllPublicProperties()) ?? [];
  return ids
    .map((id) => properties.find((item) => item._id === id || item.slug === id))
    .filter((item): item is Property => Boolean(item));
}

export async function listPublishedProperties(): Promise<Property[]> {
  return (await fetchAllPublicProperties()) ?? [];
}

export async function getFeaturedProperties(limit = 6): Promise<Property[]> {
  const backend = await fetchPublicProperties({
    featured: true,
    sort: "relevant",
    page: 1,
    limit,
  });
  return backend?.items ?? [];
}

export async function getSimilarProperties(property: Property, limit = 3): Promise<Property[]> {
  const backend = await fetchPublicProperties({
    category: property.category,
    limit: limit + 1,
    sort: "recent",
  });
  return (backend?.items ?? [])
    .filter((item) => item._id !== property._id && item.slug !== property.slug)
    .slice(0, limit);
}

export interface LocationStat {
  city: string;
  district: string;
  count: number;
  fromPrice: number;
  image: string;
}

export async function getLocationStats(): Promise<LocationStat[]> {
  const properties = (await fetchAllPublicProperties()) ?? [];
  const map = new Map<string, LocationStat>();
  for (const p of properties) {
    const existing = map.get(p.location.city);
    if (!existing) {
      map.set(p.location.city, {
        city: p.location.city,
        district: p.location.district,
        count: 1,
        fromPrice: p.price,
        image: p.images[0]?.url ?? "",
      });
    } else {
      existing.count += 1;
      existing.fromPrice = Math.min(existing.fromPrice, p.price);
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
}

export async function getCategoryCounts(): Promise<Record<string, number>> {
  const properties = (await fetchAllPublicProperties()) ?? [];
  const counts: Record<string, number> = {};
  for (const p of properties) {
    counts[p.category] = (counts[p.category] ?? 0) + 1;
  }
  return counts;
}

export async function getSiteStats() {
  const properties = (await fetchAllPublicProperties()) ?? [];
  const cities = new Set(properties.map((p) => p.location.city));
  return {
    properties: properties.length,
    cities: cities.size,
    verified: properties.filter((p) => p.verified).length,
  };
}

export function getTestimonials(): Testimonial[] {
  return TESTIMONIALS;
}

/* -------------------------------------------------------------------------- */
/*  Writes (leads, site visits)                                                */
/* -------------------------------------------------------------------------- */

export interface NewLeadInput {
  name: string;
  phone: string;
  email?: string;
  propertyId?: string | null;
  propertyTitle?: string;
  propertySlug?: string;
  budget?: number;
  locationPreference?: string;
  requirements?: string;
  source: Lead["source"];
  notes?: string;
}

export async function createLead(input: NewLeadInput): Promise<Lead> {
  const now = new Date().toISOString();
  const property = await propertyRef(input);
  const lead: Lead = {
    _id: uid(),
    name: input.name,
    phone: input.phone,
    email: input.email,
    property,
    budget: input.budget,
    locationPreference: input.locationPreference,
    requirements: input.requirements,
    source: input.source,
    assignedAgent: null,
    status: "new",
    priority: input.budget && input.budget > 10000000 ? "high" : "medium",
    notes: input.notes ? [{ author: "System", text: input.notes, createdAt: now }] : [],
    createdAt: now,
    updatedAt: now,
  };
  store.leads.unshift(lead);
  writeStored("enquiries", store.leads);

  return lead;
}

export async function listLeads(filter?: { status?: string; agentId?: string }): Promise<Lead[]> {
  let items = [...store.leads];
  if (filter?.status) items = items.filter((l) => l.status === filter.status);
  if (filter?.agentId) items = items.filter((l) => l.assignedAgent?._id === filter.agentId);
  return items;
}

export async function updateLeadStatus(id: string, status: Lead["status"]): Promise<Lead | null> {
  const lead = store.leads.find((l) => l._id === id);
  if (!lead) return null;
  lead.status = status;
  lead.updatedAt = new Date().toISOString();

  writeStored("enquiries", store.leads);
  return lead;
}

export interface NewSiteVisitInput {
  customerName: string;
  phone: string;
  email?: string;
  propertyId?: string | null;
  propertyTitle?: string;
  propertySlug?: string;
  preferredDate: string;
  preferredTime: string;
  contactPreference: "call" | "whatsapp" | "email";
  notes?: string;
}

export async function createSiteVisit(input: NewSiteVisitInput): Promise<SiteVisit> {
  const property = await propertyRef(input);
  const visit: SiteVisit = {
    _id: uid(),
    customerName: input.customerName,
    phone: input.phone,
    email: input.email,
    property,
    agent: null,
    preferredDate: input.preferredDate,
    preferredTime: input.preferredTime,
    contactPreference: input.contactPreference,
    notes: input.notes,
    status: "requested",
    createdAt: new Date().toISOString(),
  };
  store.siteVisits.unshift(visit);
  writeStored("site-visits", store.siteVisits);
  return visit;
}

export async function listSiteVisits(): Promise<SiteVisit[]> {
  return [...store.siteVisits];
}

/* -------------------------------------------------------------------------- */
/*  Smart matching                                                             */
/* -------------------------------------------------------------------------- */

export interface MatchPreferences {
  budgetMin?: number;
  budgetMax?: number;
  cities?: string[];
  areas?: string[];
  categories?: string[];
  bedrooms?: number;
  purpose?: "living" | "investment";
  amenities?: string[];
}

export interface MatchResult {
  property: Property;
  score: number;
  reasons: string[];
}

export function matchScore(property: Property, prefs: MatchPreferences): MatchResult {
  const reasons: string[] = [];
  let score = 0;
  let weight = 0;

  weight += 30;
  if (prefs.budgetMax) {
    if (property.price <= prefs.budgetMax) {
      score += 30;
      reasons.push("Within your budget");
    } else {
      const over = (property.price - prefs.budgetMax) / prefs.budgetMax;
      score += Math.max(0, 30 - over * 60);
    }
  } else {
    score += 18;
  }

  weight += 25;
  if (prefs.cities?.length) {
    if (prefs.cities.some((c) => c.toLowerCase() === property.location.city.toLowerCase())) {
      score += 25;
      reasons.push(`Located in ${property.location.city}`);
    }
  } else {
    score += 15;
  }

  weight += 20;
  if (prefs.categories?.length) {
    if (prefs.categories.includes(property.category)) {
      score += 20;
      reasons.push("Matches your property type");
    }
  } else {
    score += 12;
  }

  weight += 15;
  if (prefs.bedrooms) {
    if ((property.specifications.bedrooms ?? 0) >= prefs.bedrooms) {
      score += 15;
      reasons.push(`${property.specifications.bedrooms} bedrooms`);
    }
  } else {
    score += 9;
  }

  weight += 10;
  if (prefs.purpose === "investment") {
    if (property.category === "investment" || property.category === "rental") {
      score += 10;
      reasons.push("Suited to investment");
    } else score += 4;
  } else if (prefs.purpose === "living") {
    if (["apartment", "villa", "independent_house"].includes(property.category)) {
      score += 10;
      reasons.push("Great for living");
    } else score += 4;
  } else {
    score += 6;
  }

  const pct = Math.round((score / weight) * 100);
  return { property, score: Math.min(99, Math.max(35, pct)), reasons };
}

export async function findMatches(prefs: MatchPreferences, limit = 6): Promise<MatchResult[]> {
  const properties = (await fetchAllPublicProperties()) ?? [];
  const results = properties.map((p) => matchScore(p, prefs)).sort((a, b) => b.score - a.score);
  return results.slice(0, limit);
}

/* -------------------------------------------------------------------------- */
/*  Dashboard aggregates                                                       */
/* -------------------------------------------------------------------------- */

export async function getLeadsForUser(email?: string, phone?: string): Promise<Lead[]> {
  if (!email && !phone) return [];
  const leads = await listLeads();
  return leads.filter(
    (l) =>
      (email && l.email?.toLowerCase() === email.toLowerCase()) ||
      (phone && l.phone.replace(/\D/g, "") === phone.replace(/\D/g, "")),
  );
}

export async function getSiteVisitsForUser(email?: string, phone?: string): Promise<SiteVisit[]> {
  if (!email && !phone) return [];
  const visits = await listSiteVisits();
  return visits.filter(
    (v) =>
      (email && v.email?.toLowerCase() === email.toLowerCase()) ||
      (phone && v.phone.replace(/\D/g, "") === phone.replace(/\D/g, "")),
  );
}

export interface DashboardStats {
  totalLeads: number;
  newLeads: number;
  converted: number;
  conversionRate: number;
  siteVisits: number;
  byStatus: Record<string, number>;
  bySource: Record<string, number>;
  pipelineValue: number;
}

export async function getDashboardStats(agentId?: string): Promise<DashboardStats> {
  const leads = await listLeads(agentId ? { agentId } : undefined);
  const visits = await listSiteVisits();

  const byStatus: Record<string, number> = {};
  const bySource: Record<string, number> = {};
  let pipelineValue = 0;

  for (const l of leads) {
    byStatus[l.status] = (byStatus[l.status] ?? 0) + 1;
    bySource[l.source] = (bySource[l.source] ?? 0) + 1;
    if (!["converted", "lost"].includes(l.status) && l.budget) pipelineValue += l.budget;
  }

  const converted = byStatus["converted"] ?? 0;
  return {
    totalLeads: leads.length,
    newLeads: byStatus["new"] ?? 0,
    converted,
    conversionRate: leads.length ? Math.round((converted / leads.length) * 100) : 0,
    siteVisits: visits.length,
    byStatus,
    bySource,
    pipelineValue,
  };
}

export async function getPortfolioStats() {
  const stats = await getSiteStats();
  const properties = (await fetchAllPublicProperties()) ?? [];
  return {
    ...stats,
    totalValue: properties.reduce((sum, p) => sum + p.price, 0),
    forSale: properties.filter((p) => p.listingType === "buy").length,
    forRent: properties.filter((p) => p.listingType === "rent").length,
    pendingReview: properties.filter((p) => !p.verified).length,
  };
}
