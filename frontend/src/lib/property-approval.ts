import type { Property } from "./types";

const APPROVAL_DOCUMENT_PATTERN = /\b(dtcp|approvals?|approved)\b/i;
const BROCHURE_SOURCE_PATTERN = /\bbrochure\b/i;
const APPROVAL_OR_VERIFICATION_PATTERN = /\b(dtcp|approvals?|approved|verification|verified)\b/i;

export function hasVerifiedApprovalDocument(property: Property): boolean {
  return property.documents.some(
    (document) => document.verified && APPROVAL_DOCUMENT_PATTERN.test(document.label),
  );
}

export function hasVerifiedDtcpApproval(property: Property): boolean {
  return Boolean(property.dtcpNumber) && hasVerifiedApprovalDocument(property);
}

export function dtcpSourceLabel(property: Property): string {
  const source = [property.approvalNotes, ...property.documents.map((document) => document.label)]
    .filter(Boolean)
    .join(" ");
  return BROCHURE_SOURCE_PATTERN.test(source) ? "Brochure" : "Source documents";
}

export function propertyDtcpLine(property: Property): string | undefined {
  if (!property.dtcpNumber) return undefined;
  if (hasVerifiedDtcpApproval(property)) return `DTCP No. ${property.dtcpNumber}`;
  return dtcpSourceLabel(property) === "Brochure"
    ? `The brochure states DTCP No. ${property.dtcpNumber}`
    : `Source documents state DTCP No. ${property.dtcpNumber}`;
}

export function propertySeoApproval(property: Property): string {
  if (!property.dtcpNumber) return "Plots";
  if (hasVerifiedDtcpApproval(property)) {
    return `DTCP-approved plots (No. ${property.dtcpNumber})`;
  }

  const sourceLabel = dtcpSourceLabel(property);
  if (sourceLabel === "Brochure") {
    return `The brochure states DTCP No. ${property.dtcpNumber}`;
  }
  return `Source documents state DTCP No. ${property.dtcpNumber}`;
}

export function propertyMetaImageAlt(property: Property, alt: string, fallback: string): string {
  if (!alt || hasVerifiedApprovalDocument(property)) return alt || fallback;
  return APPROVAL_OR_VERIFICATION_PATTERN.test(alt) ? fallback : alt;
}
