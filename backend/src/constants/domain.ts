export const USER_ROLES = ["SUPER_ADMIN", "ADMIN", "STAFF"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const PROPERTY_TYPES = ["PLOT", "VILLA", "HOUSE", "APARTMENT", "COMMERCIAL", "LAND"] as const;

export const LISTING_TYPES = ["SALE", "RENT", "LEASE"] as const;

export const PRICE_UNITS = ["TOTAL", "PER_SQFT", "PER_MONTH"] as const;

export const AREA_UNITS = ["SQFT", "SQ_METERS", "ACRES", "CENTS"] as const;

export const PROPERTY_STATUSES = [
  "AVAILABLE",
  "SOLD",
  "RENTED",
  "RESERVED",
  "UNDER_OFFER",
  "UNAVAILABLE",
] as const;

export const PUBLICATION_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;

export const BLOG_STATUSES = ["DRAFT", "SCHEDULED", "PUBLISHED", "ARCHIVED"] as const;

export const PUBLICATION_FREQUENCIES = ["DAILY", "WEEKLY", "MONTHLY", "CUSTOM"] as const;

export const BLOG_LINK_STATUSES = [
  "SUGGESTED",
  "PLANNED",
  "APPLIED",
  "VERIFIED",
  "SKIPPED",
] as const;

export const FACING_DIRECTIONS = [
  "NORTH",
  "SOUTH",
  "EAST",
  "WEST",
  "NORTH_EAST",
  "NORTH_WEST",
  "SOUTH_EAST",
  "SOUTH_WEST",
] as const;

export const ENQUIRY_SOURCES = [
  "WEBSITE",
  "WHATSAPP",
  "CONTACT_FORM",
  "SITE_VISIT",
  "PHONE",
  "REFERRAL",
  "OTHER",
] as const;

export const ENQUIRY_STATUSES = ["NEW", "CONTACTED", "QUALIFIED", "CONVERTED", "LOST"] as const;

export const SITE_VISIT_STATUSES = [
  "REQUESTED",
  "CONFIRMED",
  "RESCHEDULED",
  "COMPLETED",
  "CANCELLED",
] as const;

export const LEAD_SOURCES = [
  "WEBSITE",
  "WHATSAPP",
  "CONTACT_FORM",
  "SITE_VISIT",
  "PHONE",
  "REFERRAL",
  "MANUAL",
  "OTHER",
] as const;

export const LEAD_STATUSES = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "PROPOSAL",
  "NEGOTIATION",
  "CONVERTED",
  "LOST",
] as const;

export const LEAD_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;

export const ACTIVITY_ACTIONS = [
  "LOGIN",
  "LOGIN_FAILED",
  "LOGOUT",
  "CREATE",
  "UPDATE",
  "DELETE",
  "VIEW",
  "EXPORT",
  "PUBLISH",
  "UNPUBLISH",
  "ASSIGN",
  "UPLOAD",
] as const;

export const AUDIT_TARGET_TYPES = [
  "USER",
  "PROPERTY",
  "BLOG",
  "ENQUIRY",
  "LEAD",
  "SITE_VISIT",
  "UPLOAD",
  "ACTIVITY_LOG",
] as const;

export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];

export type AuditTargetType = (typeof AUDIT_TARGET_TYPES)[number];

export type BlogStatus = (typeof BLOG_STATUSES)[number];

export type PublicationFrequency = (typeof PUBLICATION_FREQUENCIES)[number];

export type BlogLinkStatus = (typeof BLOG_LINK_STATUSES)[number];
