import fs from "node:fs";
import path from "node:path";
import { Types } from "mongoose";
import {
  disconnectDatabase,
  initializeDatabase,
} from "../src/config/database";
import {
  EnquiryModel,
  SiteVisitModel,
} from "../src/models";
import {
  ENQUIRY_SOURCES,
  ENQUIRY_STATUSES,
  SITE_VISIT_STATUSES,
} from "../src/constants/domain";

type JsonObject = Record<string, unknown>;

interface SourceFileSummary {
  file: string;
  exists: boolean;
  records: number;
  parseError?: string;
}

interface InvalidRecord {
  sourceFile: string;
  index: number;
  issues: string[];
}

interface MigrationRecord {
  collection: "enquiries" | "site_visits";
  sourceFile: string;
  sourceKey: string;
  legacyId: string;
  document: Record<string, unknown>;
}

export interface MigrationPlan {
  files: SourceFileSummary[];
  planned: MigrationRecord[];
  invalid: InvalidRecord[];
}

export interface MigrationSummary {
  files: SourceFileSummary[];
  inputRecords: number;
  plannedRecords: number;
  invalidRecords: number;
  invalid: InvalidRecord[];
  byCollection: Record<string, number>;
}

const enquiryStatusMap: Record<string, string> = {
  new: "NEW",
  contacted: "CONTACTED",
  qualified: "QUALIFIED",
  converted: "CONVERTED",
  lost: "LOST",
};

const siteVisitStatusMap: Record<string, string> = {
  requested: "REQUESTED",
  confirmed: "CONFIRMED",
  rescheduled: "RESCHEDULED",
  completed: "COMPLETED",
  cancelled: "CANCELLED",
};

const enquirySourceMap: Record<string, string> = {
  website_enquiry: "WEBSITE",
  website: "WEBSITE",
  whatsapp: "WHATSAPP",
  contact_form: "CONTACT_FORM",
  site_visit_request: "SITE_VISIT",
  phone_call: "PHONE",
  referral: "REFERRAL",
};

function dataDirectory(): string {
  return path.resolve(process.cwd(), "..", "frontend", "data");
}

function readSourceFile(filePath: string): { exists: boolean; records: JsonObject[]; parseError?: string } {
  if (!fs.existsSync(filePath)) return { exists: false, records: [] };

  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(filePath, "utf8"));
    if (!Array.isArray(parsed)) return { exists: true, records: [], parseError: "top-level JSON is not an array" };
    return {
      exists: true,
      records: parsed.filter((item): item is JsonObject => Boolean(item) && typeof item === "object"),
    };
  } catch {
    return { exists: true, records: [], parseError: "invalid JSON" };
  }
}

function requiredString(value: unknown, field: string, issues: string[]): string | undefined {
  if (typeof value !== "string" || !value.trim()) {
    issues.push(`${field} is missing or invalid`);
    return undefined;
  }
  return value.trim();
}

function optionalString(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.trim()) return undefined;
  return value.trim();
}

function parseDate(value: unknown, field: string, issues: string[]): Date | undefined {
  const text = requiredString(value, field, issues);
  if (!text) return undefined;
  const date = new Date(text);
  if (Number.isNaN(date.valueOf())) {
    issues.push(`${field} is not a valid date`);
    return undefined;
  }
  return date;
}

function propertyRef(value: unknown): { id?: Types.ObjectId; title?: string; slug?: string } {
  if (!value || typeof value !== "object") return {};
  const property = value as JsonObject;
  const id = optionalString(property._id);
  return {
    id: id && Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : undefined,
    title: optionalString(property.title),
    slug: optionalString(property.slug),
  };
}

function mapEnquiry(
  record: JsonObject,
  index: number,
  sourceFile: string,
): { item?: MigrationRecord; invalid?: InvalidRecord } {
  const issues: string[] = [];
  const legacyId = requiredString(record._id, "_id", issues);
  const customerName = requiredString(record.name, "name", issues);
  const phone = requiredString(record.phone, "phone", issues);
  const createdAt = parseDate(record.createdAt, "createdAt", issues);
  const updatedAt = parseDate(record.updatedAt, "updatedAt", issues);
  const rawStatus = optionalString(record.status)?.toLowerCase() ?? "";
  const enquiryStatus = enquiryStatusMap[rawStatus];
  if (!enquiryStatus || !ENQUIRY_STATUSES.includes(enquiryStatus as (typeof ENQUIRY_STATUSES)[number])) {
    issues.push("status cannot be mapped");
  }
  const rawSource = optionalString(record.source)?.toLowerCase() ?? "website_enquiry";
  const enquirySource = enquirySourceMap[rawSource];
  if (!enquirySource || !ENQUIRY_SOURCES.includes(enquirySource as (typeof ENQUIRY_SOURCES)[number])) {
    issues.push("source cannot be mapped");
  }
  const property = propertyRef(record.property);
  const requirements = optionalString(record.requirements);
  const locationPreference = optionalString(record.locationPreference);
  const message = [requirements, locationPreference && `Location preference: ${locationPreference}`]
    .filter(Boolean)
    .join("\n");
  const notes = Array.isArray(record.notes)
    ? record.notes.filter((note): note is string => typeof note === "string" && Boolean(note.trim()))
    : [];
  const email = optionalString(record.email);

  if (issues.length || !legacyId || !customerName || !phone || !createdAt || !updatedAt) {
    return { invalid: { sourceFile, index, issues: issues.length ? issues : ["required fields are missing"] } };
  }

  return {
    item: {
      collection: "enquiries",
      sourceFile,
      sourceKey: `${sourceFile}:${legacyId}`,
      legacyId,
      document: {
        customerName,
        phone,
        email,
        message,
        propertyId: property.id,
        propertyTitle: property.title,
        propertySlug: property.slug,
        enquirySource,
        enquiryStatus,
        internalNotes: notes.length ? notes.join("\n") : undefined,
        history: [],
        legacyId,
        sourceKey: `${sourceFile}:${legacyId}`,
        createdAt,
        updatedAt,
      },
    },
  };
}

function mapSiteVisit(
  record: JsonObject,
  index: number,
  sourceFile: string,
): { item?: MigrationRecord; invalid?: InvalidRecord } {
  const issues: string[] = [];
  const legacyId = requiredString(record._id, "_id", issues);
  const customerName = requiredString(record.customerName, "customerName", issues);
  const phone = requiredString(record.phone, "phone", issues);
  const email = requiredString(record.email, "email", issues);
  const createdAt = parseDate(record.createdAt, "createdAt", issues);
  const preferredDateText = requiredString(record.preferredDate, "preferredDate", issues);
  const preferredTime = requiredString(record.preferredTime, "preferredTime", issues);
  const preferredDate = preferredDateText ? new Date(`${preferredDateText}T00:00:00Z`) : undefined;
  if (preferredDateText && (!preferredDate || Number.isNaN(preferredDate.valueOf()))) {
    issues.push("preferredDate is not a valid date");
  }
  const rawStatus = optionalString(record.status)?.toLowerCase() ?? "requested";
  const status = siteVisitStatusMap[rawStatus];
  if (!status || !SITE_VISIT_STATUSES.includes(status as (typeof SITE_VISIT_STATUSES)[number])) {
    issues.push("status cannot be mapped");
  }
  const contactPreference = optionalString(record.contactPreference)?.toLowerCase();
  if (!contactPreference || !["call", "whatsapp", "email"].includes(contactPreference)) {
    issues.push("contactPreference cannot be mapped");
  }
  const property = propertyRef(record.property);

  if (
    issues.length ||
    !legacyId ||
    !customerName ||
    !phone ||
    !email ||
    !createdAt ||
    !preferredDate ||
    !preferredTime ||
    !status ||
    !contactPreference
  ) {
    return { invalid: { sourceFile, index, issues: issues.length ? issues : ["required fields are missing"] } };
  }

  return {
    item: {
      collection: "site_visits",
      sourceFile,
      sourceKey: `${sourceFile}:${legacyId}`,
      legacyId,
      document: {
        customerName,
        phone,
        email,
        notes: optionalString(record.notes),
        propertyId: property.id,
        propertyTitle: property.title,
        propertySlug: property.slug,
        preferredDate,
        preferredTime,
        contactPreference,
        status,
        history: [],
        legacyId,
        sourceKey: `${sourceFile}:${legacyId}`,
        createdAt,
      },
    },
  };
}

export function buildMigrationPlan(directory = dataDirectory()): MigrationPlan {
  const enquiryFile = "enquiries.json";
  const siteVisitFile = "site-visits.json";
  const enquiries = readSourceFile(path.join(directory, enquiryFile));
  const siteVisits = readSourceFile(path.join(directory, siteVisitFile));

  const planned: MigrationRecord[] = [];
  const invalid: InvalidRecord[] = [];

  enquiries.records.forEach((record, index) => {
    const result = mapEnquiry(record, index, enquiryFile);
    if (result.item) planned.push(result.item);
    if (result.invalid) invalid.push(result.invalid);
  });
  siteVisits.records.forEach((record, index) => {
    const result = mapSiteVisit(record, index, siteVisitFile);
    if (result.item) planned.push(result.item);
    if (result.invalid) invalid.push(result.invalid);
  });

  const seen = new Set<string>();
  const deduplicated = planned.filter((record) => {
    if (seen.has(record.sourceKey)) return false;
    seen.add(record.sourceKey);
    return true;
  });

  return {
    files: [
      { file: enquiryFile, exists: enquiries.exists, records: enquiries.records.length, parseError: enquiries.parseError },
      { file: siteVisitFile, exists: siteVisits.exists, records: siteVisits.records.length, parseError: siteVisits.parseError },
    ],
    planned: deduplicated,
    invalid,
  };
}

export function summarizeMigrationPlan(plan: MigrationPlan): MigrationSummary {
  const byCollection: Record<string, number> = {};
  for (const record of plan.planned) {
    byCollection[record.collection] = (byCollection[record.collection] ?? 0) + 1;
  }

  return {
    files: plan.files,
    inputRecords: plan.files.reduce((total, file) => total + file.records, 0),
    plannedRecords: plan.planned.length,
    invalidRecords: plan.invalid.length,
    invalid: plan.invalid,
    byCollection,
  };
}

async function executeMigration(plan: MigrationPlan): Promise<void> {
  let inserted = 0;
  let skipped = 0;

  await initializeDatabase();
  try {
    for (const record of plan.planned) {
      const model = record.collection === "enquiries" ? EnquiryModel : SiteVisitModel;
      const result = await model.updateOne(
        { sourceKey: record.sourceKey },
        { $setOnInsert: record.document },
        { upsert: true, timestamps: false },
      );
      if (result.upsertedCount === 1) inserted += 1;
      else skipped += 1;
    }
  } finally {
    await disconnectDatabase();
  }

  console.log(
    JSON.stringify(
      {
        ...summarizeMigrationPlan(plan),
        executed: true,
        inserted,
        skipped,
      },
      null,
      2,
    ),
  );
}

async function main(): Promise<void> {
  const plan = buildMigrationPlan();
  const summary = summarizeMigrationPlan(plan);

  if (process.argv.includes("--dry-run") || !process.argv.includes("--confirm")) {
    console.log(JSON.stringify({ ...summary, executed: false }, null, 2));
    if (process.argv.includes("--confirm") === false && !process.argv.includes("--dry-run")) {
      console.error("Execute requires explicit confirmation: npm run migrate:execute -- --confirm");
      process.exitCode = 1;
    }
    return;
  }

  await executeMigration(plan);
}

if (require.main === module) {
  void main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
