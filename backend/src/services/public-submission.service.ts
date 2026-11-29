import { EnquiryModel, LeadModel } from "../models";
import { serializeRecord } from "../utils/serialize";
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
  const baseMessage = input.message?.trim() || `I am interested in ${property.title}.`;
  const enquiry = await EnquiryModel.create({
    customerName: input.customerName,
    phone: input.phone,
    email: input.email,
    message: normalizeMessage(input, baseMessage),
    propertyId: property.id,
    propertyTitle: property.title,
    enquirySource: input.enquirySource,
    enquiryStatus: "NEW",
    history: [],
  });

  const record = serializeRecord(enquiry);
  return {
    id: record.id,
    enquiryId: record.id,
    status: record.enquiryStatus ?? "NEW",
    propertyId: property.id,
    propertyTitle: property.title,
  };
}
