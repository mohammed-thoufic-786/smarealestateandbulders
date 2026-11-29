"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Archive, Loader2 } from "lucide-react";
import { useAdminAuth } from "@/components/admin/admin-auth-provider";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { AdminStateMessage } from "@/components/admin/admin-shell";
import { PropertyForm } from "@/components/admin/property-form";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/providers/app-providers";
import { adminApi, type AdminRecord } from "@/lib/admin-api";
import { adminErrorMessage } from "@/lib/admin-format";

export default function EditPropertyPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAdminAuth();
  const { toast } = useToast();
  const [property, setProperty] = useState<AdminRecord | null>(null);
  const [error, setError] = useState("");
  const [archiving, setArchiving] = useState(false);

  useEffect(() => {
    let active = true;
    adminApi
      .getProperty(params.id)
      .then((record) => {
        if (active) setProperty(record);
      })
      .catch((caught) => {
        if (active) setError(adminErrorMessage(caught, "The property could not be loaded."));
      });
    return () => {
      active = false;
    };
  }, [params.id]);

  async function onArchive() {
    if (!window.confirm("Archive this property? It will be hidden from public listings.")) return;
    setArchiving(true);
    try {
      await adminApi.archiveProperty(params.id);
      toast("Property archived.", "success");
      router.push("/admin/properties");
      router.refresh();
    } catch (caught) {
      toast(adminErrorMessage(caught, "Archive failed."), "error");
    } finally {
      setArchiving(false);
    }
  }

  return (
    <AdminPageShell>
      <div className="min-w-0 space-y-8">
        <AdminPageHeader
          eyebrow="Inventory"
          title="Edit property"
          description="Update catalogue details, images and publication status."
          backHref="/admin/properties"
          backLabel="Back to properties"
          actions={
            user?.role !== "STAFF" && property ? (
              <Button
                type="button"
                variant="danger"
                onClick={onArchive}
                disabled={archiving}
                className="w-full sm:w-auto"
              >
                {archiving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Archive className="h-4 w-4" />}
                {archiving ? "Archiving" : "Archive"}
              </Button>
            ) : undefined
          }
        />

        {error ? (
          <AdminStateMessage title="Load failed" message={error} tone="error" />
        ) : !property ? (
          <AdminStateMessage title="Loading property" message="Fetching the record." />
        ) : (
          <div className="min-w-0 rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-8">
            <PropertyForm initial={property} mode="edit" />
          </div>
        )}
      </div>
    </AdminPageShell>
  );
}
