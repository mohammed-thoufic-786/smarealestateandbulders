"use client";

import { useRef, useState } from "react";
import { MessageCircle } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/providers/app-providers";
import { getGa4PageContext, safeWhatsappUrl, trackGa4Event } from "@/lib/ga4";
import { trackAnalyticsEvent } from "@/lib/analytics";
import {
  buildEnquiryWhatsappUrl,
  claimEnquirySubmission,
  notifyEnquiryCreated,
  releaseEnquirySubmission,
  validateEnquiryForm,
  type EnquiryFormValues,
} from "@/lib/enquiry";
import { submitPublicEnquiry } from "@/lib/public-submissions";
import { cn } from "@/lib/utils";

interface Props {
  propertyId: string;
  propertyTitle: string;
  propertySlug?: string;
  analyticsLocation?: string;
  triggerLabel?: React.ReactNode;
  triggerVariant?: "primary" | "secondary" | "ghost" | "light" | "outline" | "danger";
  triggerSize?: "sm" | "md" | "lg" | "icon";
  triggerClassName?: string;
  triggerAriaLabel?: string;
}

function emptyForm(propertyId: string, propertyTitle: string): EnquiryFormValues {
  return {
    customerName: "",
    phone: "",
    email: "",
    message: "",
    propertyId,
    propertyTitle,
  };
}

export function EnquiryModal({
  propertyId,
  propertyTitle,
  propertySlug,
  analyticsLocation = "property",
  triggerLabel = "Enquire now",
  triggerVariant = "primary",
  triggerSize = "md",
  triggerClassName,
  triggerAriaLabel,
}: Props) {
  const { toast } = useToast();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(() => emptyForm(propertyId, propertyTitle));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState("");

  function update<K extends keyof EnquiryFormValues>(key: K, value: EnquiryFormValues[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  }

  function closeAndReset() {
    setOpen(false);
    setForm(emptyForm(propertyId, propertyTitle));
    setErrors({});
    setSubmitting(false);
    setWhatsappUrl("");
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting) return;

    const validationErrors = validateEnquiryForm(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    const token = claimEnquirySubmission(form);
    if (!token) {
      toast("This enquiry has already been submitted. Please wait before trying again.", "info");
      return;
    }

    setSubmitting(true);
    setWhatsappUrl("");
    const popup = window.open("", "_blank");

    try {
      const saved = await submitPublicEnquiry({
        name: form.customerName,
        phone: form.phone,
        email: form.email,
        message: form.message,
        propertyId: form.propertyId,
        propertySlug,
        enquirySource: "WEBSITE",
        contactPreference: "whatsapp",
      });

      const url = buildEnquiryWhatsappUrl({
        customerName: form.customerName,
        customerPhone: form.phone,
        customerEmail: form.email,
        propertyTitle: saved.propertyTitle || form.propertyTitle,
        propertyId: saved.propertyId || form.propertyId,
        enquiryId: saved.enquiryId || saved.id,
        customerMessage: form.message,
      });
      setWhatsappUrl(url);
      try {
        if (popup) {
          popup.location.assign(url);
          popup.opener = null;
        }
      } catch {
        setWhatsappUrl(url);
      }

      notifyEnquiryCreated();
      trackAnalyticsEvent("Lead", {
        content_name: "Property enquiry",
        content_category: form.propertyId,
        content_ids: form.propertyId,
      });
      const page = getGa4PageContext();
      trackGa4Event(
        "generate_lead",
        {
          ...page,
          value: 1,
          currency: "INR",
          lead_id: saved.enquiryId || saved.id,
          property_id: form.propertyId,
          form_id: "property_enquiry_form",
        },
        { dedupeKey: `enquiry:${saved.enquiryId || saved.id}` },
      );
      trackGa4Event(
        "whatsapp_click",
        {
          ...page,
          link_url: safeWhatsappUrl("https://wa.me/"),
          link_text: "Continue to WhatsApp",
          button_location: "property_enquiry_form",
          property_name: form.propertyTitle,
          form_id: "property_enquiry_form",
          transport_type: "beacon",
        },
        { dedupeKey: `whatsapp:property_enquiry_form:${form.propertyId}:${page.page_path}` },
      );
      toast("Enquiry saved. Please press Send in WhatsApp to continue.", "success");
    } catch {
      popup?.close();
      releaseEnquirySubmission(token);
      toast("We could not save your enquiry. Please check your details and try again.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={triggerAriaLabel}
        data-analytics-event="select_content"
        data-analytics-content-id="property_enquiry"
        data-analytics-content-name={propertyTitle}
        data-analytics-location={analyticsLocation}
        className={cn(buttonVariants({ variant: triggerVariant, size: triggerSize }), triggerClassName)}
      >
        {triggerLabel}
      </button>

      <Modal
        open={open}
        onClose={closeAndReset}
        returnFocusRef={triggerRef}
        title="Enquire about this property"
        description="Your details are saved first, then WhatsApp opens with a prefilled message for you to send."
        footer={
          <div className="flex flex-col gap-3 sm:flex-row">
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ className: "w-full sm:w-auto sm:flex-1" })}
              >
                <MessageCircle className="h-4 w-4" />
                Continue to WhatsApp
              </a>
            ) : (
              <Button
                type="submit"
                form="property-enquiry-form"
                className="w-full sm:w-auto sm:flex-1"
                disabled={submitting}
              >
                {submitting ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
                ) : (
                  <MessageCircle className="h-4 w-4" />
                )}
                {submitting ? "Saving enquiry..." : "Submit Enquiry"}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={closeAndReset}
              disabled={submitting}
              className="w-full shrink-0 border-gold/45 bg-white/5 text-white hover:border-gold hover:bg-white/10 hover:text-white focus-visible:outline-gold active:bg-white/15 sm:w-auto"
            >
              Close
            </Button>
          </div>
        }
      >
        <form id="property-enquiry-form" onSubmit={submit} className="space-y-4">
          <div className="grid gap-3 rounded-xl border border-gold/25 bg-espresso/50 px-4 py-3 sm:grid-cols-2">
            <div>
              <p className="text-eyebrow font-semibold uppercase tracking-wide text-white/60">Property</p>
              <p className="mt-0.5 line-clamp-1 text-nav font-semibold text-white">{propertyTitle}</p>
            </div>
            <div>
              <p className="text-eyebrow font-semibold uppercase tracking-wide text-white/60">Property ID</p>
              <p className="mt-0.5 truncate text-nav text-white">{propertyId}</p>
            </div>
          </div>

          <Input
            autoFocus
            data-autofocus
            label="Full name"
            name="customerName"
            value={form.customerName}
            onChange={(event) => update("customerName", event.target.value)}
            error={errors.customerName}
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Mobile number"
              name="phone"
              type="tel"
              value={form.phone}
              onChange={(event) => update("phone", event.target.value)}
              error={errors.phone}
              placeholder="9876543210"
              required
            />
            <Input
              label="Email address (optional)"
              name="email"
              type="email"
              value={form.email}
              onChange={(event) => update("email", event.target.value)}
              error={errors.email}
            />
          </div>
          <Textarea
            label="Message (optional)"
            name="message"
            value={form.message}
            onChange={(event) => update("message", event.target.value)}
            error={errors.message}
            placeholder="Tell us what you would like to know about this property."
            rows={4}
          />
          {whatsappUrl ? (
            <p className="rounded-xl border border-gold/25 bg-primary/5 px-4 py-3 text-sm text-primary" role="status">
              Saved successfully. If WhatsApp did not open, use “Continue to WhatsApp” below and press Send there.
            </p>
          ) : null}
        </form>
      </Modal>
    </>
  );
}
