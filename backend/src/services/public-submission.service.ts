import { EnquiryModel, LeadModel } from "../models";
import { serializeRecord } from "../utils/serialize";
import { buildSubmissionDedupeKey, isDuplicateKeyError } from "./submission-dedupe";
import { createPublicSiteVisit } from "./site-visit.service";
import { requirePublishedProperty, resolvePublishedPropertyId } from "./public-property.service";
import type { PublicEnquiryInput, PublicLeadInput } from "../validators/public.validator";

function normalizeMessage(input: PublicEnquiryInput, baseMessage: string): string {
  const details = [
    input.preferredDate ? `Preferred date: ${input.preferredDate}` : "",
    input.preferredTime ? `Preferred time: ${input.preferredTime}` : "",
    input.contactPreference ? `Contact preference: ${input.contactPreference}` : "",
  ].filter(Boolean);

  if (!details.length) return baseMessage;
  return `${baseMessage}\n${details.join("\n")}`;
}

function enquiryResult(record: Record<string, unknown>): Record<string, unknown> {
  return {
    id: record.id,
    enquiryId: record.id,
    status: record.enquiryStatus ?? "NEW",
    propertyId: record.propertyId,
    propertyTitle: record.propertyTitle,
  };
}

export async function createPublicLead(input: PublicLeadInput): Promise<Record<string, unknown>> {
  const interestedProperty = await resolvePublishedPropertyId(input.propertySlug);
  const lead = await LeadModel.create({
    customerName: input.customerName,
    phone: input.phone,
    email: input.email,
    message: input.message,
    source: input.source,
    interestedProperty,
    status: "NEW",
    priority: "MEDIUM",
  });

  const record = serializeRecord(lead);
  return { id: record.id, status: record.status ?? "NEW" };
}

export async function createPublicEnquiry(
  input: PublicEnquiryInput,
): Promise<Record<string, unknown>> {
  const property = await requirePublishedProperty({
    propertyId: input.propertyId,
    propertySlug: input.propertySlug,
  });

  if (
    input.enquirySource === "SITE_VISIT" &&
    input.email &&
    input.preferredDate &&
    input.preferredTime &&
    input.contactPreference
  ) {
    const visit = await createPublicSiteVisit({
      customerName: input.customerName,
      phone: input.phone,
      email: input.email,
      message: input.message,
      propertyId: property.id,
      propertySlug: input.propertySlug,
      preferredDate: input.preferredDate,
      preferredTime: input.preferredTime,
      contactPreference: input.contactPreference,
    });
    return {
      id: visit.id,
      enquiryId: visit.id,
      status: visit.status,
      propertyId: visit.propertyId,
      propertyTitle: visit.propertyTitle,
    };
  }

  const baseMessage = input.message?.trim() || `I am interested in ${property.title}.`;
  const dedupeKey = buildSubmissionDedupeKey("enquiry", 600_000, [
    input.customerName,
    input.phone,
    input.email,
    baseMessage,
    input.enquirySource,
    property.id,
  ]);

  const existing = await EnquiryModel.findOne({ dedupeKey }).lean().exec();
  if (existing) return enquiryResult(serializeRecord(existing));

  try {
    const enquiry = await EnquiryModel.create({
      customerName: input.customerName,
      phone: input.phone,
      email: input.email,
      message: normalizeMessage(input, baseMessage),
      propertyId: property.id,
      propertyTitle: property.title,
      propertySlug: input.propertySlug,
      enquirySource: input.enquirySource,
      enquiryStatus: "NEW",
      history: [],
      dedupeKey,
    });

    return enquiryResult(serializeRecord(enquiry));
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
    const duplicate = await EnquiryModel.findOne({ dedupeKey }).lean().exec();
    if (!duplicate) throw new Error("Duplicate enquiry could not be loaded");
    return enquiryResult(serializeRecord(duplicate));
  }
}
