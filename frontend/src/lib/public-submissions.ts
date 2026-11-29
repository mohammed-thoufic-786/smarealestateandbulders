interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  error?: { code?: string; message?: string };
}

export interface PublicLeadSubmission {
  name: string;
  phone: string;
  email?: string;
  message?: string;
  propertySlug?: string;
  source?: "CONTACT_FORM" | "SITE_VISIT" | "WEBSITE" | "WHATSAPP";
}

export interface PublicEnquirySubmission {
  name: string;
  phone: string;
  email?: string;
  message?: string;
  propertyId?: string;
  propertySlug?: string;
  enquirySource?: "CONTACT_FORM" | "SITE_VISIT" | "WEBSITE" | "WHATSAPP";
  preferredDate?: string;
  preferredTime?: string;
  contactPreference?: "call" | "whatsapp" | "email";
}

export interface PublicEnquiryResult {
  id: string;
  enquiryId?: string;
  status: string;
  propertyId?: string;
  propertyTitle?: string;
}

export interface PublicSiteVisitSubmission {
  name: string;
  phone: string;
  email: string;
  message?: string;
  propertyId?: string;
  propertySlug?: string;
  preferredDate: string;
  preferredTime: string;
  contactPreference: "call" | "whatsapp" | "email";
}

export interface PublicSiteVisitResult {
  id: string;
  status: string;
  propertyId?: string;
  propertyTitle?: string;
  preferredDate?: string;
  preferredTime?: string;
}

export class PublicSubmissionError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "PublicSubmissionError";
    this.status = status;
    this.code = code;
  }
}

async function getCsrfToken(): Promise<string> {
  try {
    const response = await fetch("/api/v1/auth/csrf", {
      credentials: "include",
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error("CSRF request failed");
    const payload = (await response.json()) as ApiEnvelope<{ csrfToken: string }>;
    if (!payload.success || !payload.data?.csrfToken) throw new Error("CSRF token unavailable");
    return payload.data.csrfToken;
  } catch {
    throw new PublicSubmissionError("Unable to start the submission. Please try again.", 0);
  }
}

async function postPublicResult<T>(path: string, body: unknown): Promise<T> {
  const token = await getCsrfToken();

  let response: Response;
  try {
    response = await fetch(`/api/v1/public/${path}`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "x-csrf-token": token,
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new PublicSubmissionError("Unable to reach the server. Please try again.", 0);
  }

  let payload: ApiEnvelope<T>;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    throw new PublicSubmissionError("The server returned an invalid response. Please try again.", response.status);
  }

  if (!response.ok || payload.success !== true) {
    throw new PublicSubmissionError(
      payload.error?.message || "Your enquiry could not be saved. Please try again.",
      response.status,
      payload.error?.code,
    );
  }

  return payload.data;
}

async function postPublic<T>(path: string, body: T): Promise<boolean> {
  try {
    await postPublicResult(path, body);
    return true;
  } catch {
    return false;
  }
}

export function submitPublicLead(input: PublicLeadSubmission): Promise<boolean> {
  return postPublic("leads", {
    customerName: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email?.trim() || undefined,
    message: input.message?.trim() || undefined,
    propertySlug: input.propertySlug,
    source: input.source ?? "CONTACT_FORM",
  });
}

export function submitPublicEnquiry(
  input: PublicEnquirySubmission,
): Promise<PublicEnquiryResult> {
  return postPublicResult<PublicEnquiryResult>("enquiries", {
    customerName: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email?.trim() || undefined,
    message: input.message?.trim() || undefined,
    propertyId: input.propertyId,
    propertySlug: input.propertySlug,
    enquirySource: input.enquirySource ?? "WEBSITE",
    preferredDate: input.preferredDate,
    preferredTime: input.preferredTime,
    contactPreference: input.contactPreference,
  });
}

export function submitPublicSiteVisit(
  input: PublicSiteVisitSubmission,
): Promise<PublicSiteVisitResult> {
  return postPublicResult<PublicSiteVisitResult>("site-visits", {
    customerName: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email.trim(),
    message: input.message?.trim() || undefined,
    propertyId: input.propertyId,
    propertySlug: input.propertySlug,
    preferredDate: input.preferredDate,
    preferredTime: input.preferredTime,
    contactPreference: input.contactPreference,
  });
}
