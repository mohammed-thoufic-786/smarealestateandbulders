"use client";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { PropertyForm } from "@/components/admin/property-form";

export default function NewPropertyPage() {
  return (
    <AdminPageShell>
      <div className="min-w-0 space-y-8">
        <AdminPageHeader
          eyebrow="Inventory"
          title="New property"
          description="Create a catalogue record and select Cloudinary images."
          backHref="/admin/properties"
          backLabel="Back to properties"
        />
        <div className="min-w-0 rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-8">
          <PropertyForm mode="create" />
        </div>
      </div>
    </AdminPageShell>
  );
}
