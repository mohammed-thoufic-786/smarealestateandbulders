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

const statuses = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "CONVERTED", "LOST"];
const priorities = ["LOW", "MEDIUM", "HIGH", "URGENT"];

export default function LeadDetailPage() {
  const params = useParams<{ id: string }>();
  const { toast } = useToast();
  const [lead, setLead] = useState<AdminRecord | null>(null);
  const [status, setStatus] = useState("NEW");
  const [priority, setPriority] = useState("MEDIUM");
  const [followUp, setFollowUp] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    adminApi
      .getLead(params.id)
      .then((record) => {
        if (!active) return;
        setLead(record);
        setStatus(adminText(record.status, "NEW"));
        setPriority(adminText(record.priority, "MEDIUM"));
        setFollowUp(toDateTimeLocal(record.nextFollowUp));
      })
      .catch((caught) => {
        if (active) setError(adminErrorMessage(caught, "The lead could not be loaded."));
      });
    return () => {
      active = false;
    };
  }, [params.id]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    const payload: Record<string, unknown> = { status, priority };
    if (followUp) payload.nextFollowUp = new Date(followUp).toISOString();
    if (note.trim()) payload.note = note.trim();
    try {
      const updated = await adminApi.updateLead(params.id, payload);
      setLead(updated);
      setNote("");
      toast("Lead updated.", "success");
    } catch (caught) {
      toast(adminErrorMessage(caught, "The lead could not be updated."), "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminPageShell>
      <div className="min-w-0 space-y-8">
        <AdminPageHeader
          eyebrow="Pipeline"
          title={lead ? adminText(lead.customerName) : "Lead"}
          description="Review contact details and update the sales pipeline."
          backHref="/admin/leads"
          backLabel="Back to leads"
        />

        {error ? (
          <AdminStateMessage title="Load failed" message={error} tone="error" />
        ) : !lead ? (
          <AdminStateMessage title="Loading lead" message="Fetching the record." />
        ) : (
          <AdminDetailGrid>
            <section className="min-w-0 rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-6">
              <h2 className="break-words font-display text-2xl text-primary">Contact details</h2>
              <AdminKeyValueList
                items={[
                  { label: "Phone", value: adminText(lead.phone) },
                  { label: "Email", value: adminText(lead.email) },
                  { label: "Source", value: adminText(lead.source) },
                  { label: "Created", value: adminDate(lead.createdAt) },
                ]}
              />
              {lead.message ? (
                <p className="mt-6 min-w-0 break-words rounded-2xl bg-cream/60 p-4 text-body text-primary [overflow-wrap:anywhere]">
                  {adminText(lead.message)}
                </p>
              ) : null}
              {Array.isArray(lead.notes) && lead.notes.length > 0 ? (
                <div className="mt-6 min-w-0">
                  <h3 className="font-semibold text-primary">Notes</h3>
                  <ul className="mt-3 space-y-2">
                    {lead.notes.map((entry, index) => (
                      <li
                        key={index}
                        className="min-w-0 break-words rounded-xl border border-line bg-cream/40 px-4 py-3 text-sm text-body [overflow-wrap:anywhere]"
                      >
                        {adminText((entry as AdminRecord)?.text)}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>

            <form
              onSubmit={onSubmit}
              className="min-w-0 space-y-5 rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-6"
            >
              <h2 className="break-words font-display text-2xl text-primary">Update lead</h2>
              <div className="grid min-w-0 gap-5 sm:grid-cols-2">
                <Select label="Status" name="status" value={status} onChange={(event) => setStatus(event.target.value)}>
                  {statuses.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </Select>
                <Select label="Priority" name="priority" value={priority} onChange={(event) => setPriority(event.target.value)}>
                  {priorities.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </Select>
              </div>
              <Input label="Next follow-up" name="followUp" type="datetime-local" value={followUp} onChange={(event) => setFollowUp(event.target.value)} />
              <Textarea label="Add note" name="note" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Optional note for the timeline" />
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
