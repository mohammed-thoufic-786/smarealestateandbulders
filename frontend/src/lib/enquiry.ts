import { enquiryWhatsappMessage, whatsappLink } from "@/lib/business-config";
import { claimSubmissionToken, releaseSubmissionToken } from "@/lib/submission-dedupe";
import { isValidMobile } from "@/lib/validation";

export const ENQUIRY_REFRESH_KEY = "sma:enquiry-created";

export interface EnquiryFormValues {
  customerName: string;
  phone: string;
  email: string;
  message: string;
  propertyId: string;
  propertyTitle: string;
  propertySlug?: string;
}

export interface EnquiryWhatsappDetails {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  propertyTitle: string;
  propertyId: string;
  enquiryId: string;
  customerMessage?: string;
}

export function validateEnquiryForm(values: EnquiryFormValues): Record<string, string> {
  const errors: Record<string, string> = {};

  if (values.customerName.trim().length < 2) {
    errors.customerName = "Please enter your full name.";
  }
  if (!isValidMobile(values.phone)) {
    errors.phone = "Enter a valid 10-digit Indian mobile number.";
  }
  if (values.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = "Enter a valid email address.";
  }
  if (values.message.trim().length > 4000) {
    errors.message = "Message must be 4000 characters or fewer.";
  }
  if (!values.propertyId.trim()) {
    errors.propertyId = "Property details are missing. Please reopen the enquiry form.";
  }

  return errors;
}

export function buildEnquiryWhatsappUrl(details: EnquiryWhatsappDetails): string {
  return whatsappLink(enquiryWhatsappMessage(details));
}

export function claimEnquirySubmission(values: EnquiryFormValues): string | null {
  const token = `enquiry:${values.propertyId}:${values.phone.replace(/\D/g, "")}`;
  return claimSubmissionToken(token) ? token : null;
}

export function releaseEnquirySubmission(token: string | null): void {
  if (token) releaseSubmissionToken(token);
}

export function notifyEnquiryCreated(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ENQUIRY_REFRESH_KEY, String(Date.now()));
  } catch {
    return;
  }
}
