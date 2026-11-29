"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { AdminDetailGrid, AdminKeyValueList } from "@/components/admin/admin-detail-grid";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { AdminStateMessage } from "@/components/admin/admin-shell";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/providers/app-providers";
import { adminApi, type AdminRecord } from "@/lib/admin-api";
import { adminDate, adminErrorMessage, adminText, toDateTimeLocal } from "@/lib/admin-format";

const statuses = ["NEW", "CONTACTED", "QUALIFIED", "CONVERTED", "LOST"];

export default function EnquiryDetailPage() {
  const params = useParams<{ id: string }>();
  const { toast } = useToast();
  const [enquiry, setEnquiry] = useState<AdminRecord | null>(null);
  const [status, setStatus] = useState("NEW");
  const [followUp, setFollowUp] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    adminApi
      .getEnquiry(params.id)
      .then((record) => {
        if (!active) return;
        setEnquiry(record);
        setStatus(adminText(record.enquiryStatus, "NEW"));
        setFollowUp(toDateTimeLocal(record.followUpDate));
        setInternalNotes(adminText(record.internalNotes, ""));
      })
      .catch((caught) => {
        if (active) setError(adminErrorMessage(caught, "The enquiry could not be loaded."));
      });
    return () => {
      active = false;
    };
  }, [params.id]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    const payload: Record<string, unknown> = {
      enquiryStatus: status,
      internalNotes: internalNotes.trim(),
    };
    if (followUp) payload.followUpDate = new Date(followUp).toISOString();
    if (note.trim()) payload.note = note.trim();
    try {
      const updated = await adminApi.updateEnquiry(params.id, payload);
      setEnquiry(updated);
      setNote("");
      toast("Enquiry updated.", "success");
    } catch (caught) {
      toast(adminErrorMessage(caught, "The enquiry could not be updated."), "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminPageShell>
      <div className="min-w-0 space-y-8">
        <AdminPageHeader
          eyebrow="Inbox"
          title={enquiry ? adminText(enquiry.customerName) : "Enquiry"}
          description="Review the message and manage follow-up."
          backHref="/admin/enquiries"
          backLabel="Back to enquiries"
        />

        {error ? (
          <AdminStateMessage title="Load failed" message={error} tone="error" />
        ) : !enquiry ? (
          <AdminStateMessage title="Loading enquiry" message="Fetching the record." />
        ) : (
          <AdminDetailGrid>
            <section className="min-w-0 rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-6">
              <h2 className="break-words font-display text-2xl text-primary">Message</h2>
              <AdminKeyValueList
                items={[
                  { label: "Phone", value: adminText(enquiry.phone) },
                  { label: "Email", value: adminText(enquiry.email) },
                  { label: "Property", value: adminText(enquiry.propertyTitle) },
                  { label: "Source", value: adminText(enquiry.enquirySource) },
                  { label: "Created", value: adminDate(enquiry.createdAt) },
                ]}
              />
              <p className="mt-6 min-w-0 break-words rounded-2xl bg-cream/60 p-4 text-body text-primary [overflow-wrap:anywhere]">
                {adminText(enquiry.message)}
              </p>
              {Array.isArray(enquiry.history) && enquiry.history.length > 0 ? (
                <div className="mt-6 min-w-0">
                  <h3 className="font-semibold text-primary">History</h3>
                  <ul className="mt-3 space-y-2">
                    {enquiry.history.map((entry, index) => {
                      const item = entry as AdminRecord;
                      return (
                        <li
                          key={index}
                          className="min-w-0 break-words rounded-xl border border-line bg-cream/40 px-4 py-3 text-sm text-body [overflow-wrap:anywhere]"
                        >
                          <span className="font-semibold text-primary">{adminText(item.status)}</span>
                          {adminText(item.note, "") ? ` — ${adminText(item.note)}` : ""}
                          <span className="block text-xs text-muted">{adminDate(item.createdAt)}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : null}
            </section>

            <form
              onSubmit={onSubmit}
              className="min-w-0 space-y-5 rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-6"
            >
              <h2 className="break-words font-display text-2xl text-primary">Update enquiry</h2>
              <Select label="Status" name="enquiryStatus" value={status} onChange={(event) => setStatus(event.target.value)}>
                {statuses.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
              <Input label="Follow-up date" name="followUp" type="datetime-local" value={followUp} onChange={(event) => setFollowUp(event.target.value)} />
              <Textarea label="Internal notes" name="internalNotes" value={internalNotes} onChange={(event) => setInternalNotes(event.target.value)} />
              <Textarea label="Add history note" name="note" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Optional note for the timeline" />
              <Button type="submit" size="lg" className="w-full" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {saving ? "Saving" : "Save update"}
              </Button>
            </form>
          </AdminDetailGrid>
        )}
      </div>
    </AdminPageShell>
  );
}
