"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Plus, Search } from "lucide-react";
import {
  AdminDataTable,
  type AdminDataTableColumn,
} from "@/components/admin/admin-data-table";
import { AdminFilterBar } from "@/components/admin/admin-filter-bar";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { AdminStateMessage } from "@/components/admin/admin-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminApi, type AdminRecord } from "@/lib/admin-api";
import { adminDate, adminText } from "@/lib/admin-format";

export default function AdminPropertiesPage() {
  const [search, setSearch] = useState("");
  const [applied, setApplied] = useState("");
  const [items, setItems] = useState<AdminRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    adminApi
      .listProperties(applied ? { q: applied } : {})
      .then((result) => {
        if (!active) return;
        setItems(result.items);
        setTotal(result.pagination?.total ?? result.items.length);
        setError("");
      })
      .catch(() => {
        if (active) setError("Properties could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applied]);

  const columns: AdminDataTableColumn<AdminRecord>[] = [
    {
      id: "title",
      header: "Property",
      primary: true,
      cell: (item) => (
        <span className="break-words font-semibold text-primary [overflow-wrap:anywhere]">
          {adminText(item.title)}
        </span>
      ),
    },
    { id: "city", header: "City", cell: (item) => adminText(item.city) },
    { id: "status", header: "Status", cell: (item) => adminText(item.publicationStatus) },
    { id: "price", header: "Price", cell: (item) => adminText(item.price) },
    { id: "updated", header: "Updated", cell: (item) => adminDate(item.updatedAt) },
    {
      id: "actions",
      header: "",
      mobile: false,
      cell: (item) => (
        <Link
          href={`/admin/properties/${adminText(item.id, "")}`}
          className="font-semibold text-primary-deep hover:text-gold"
        >
          Edit
        </Link>
      ),
    },
  ];

  return (
    <AdminPageShell>
      <div className="min-w-0 space-y-8">
        <AdminPageHeader
          eyebrow="Inventory"
          title="Properties"
          description={`${total} records in the catalogue.`}
          actions={
            <Link href="/admin/properties/new" className="w-full sm:w-auto">
              <Button size="lg" className="w-full sm:w-auto">
                <Plus className="h-4 w-4" /> New property
              </Button>
            </Link>
          }
        />

        <AdminFilterBar
          onSubmit={(event) => {
            event.preventDefault();
            setLoading(true);
            setApplied(search.trim());
          }}
          className="sm:grid-cols-[minmax(0,1fr)_auto]"
        >
          <Input
            label="Search"
            name="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Title, city, or description"
          />
          <Button type="submit" variant="secondary" size="lg" className="w-full sm:w-auto">
            <Search className="h-4 w-4" /> Search
          </Button>
        </AdminFilterBar>

        {error && <AdminStateMessage title="Load failed" message={error} tone="error" />}
        {loading ? (
          <AdminStateMessage title="Loading properties" message="Fetching the latest catalogue." />
        ) : (
          <AdminDataTable
            columns={columns}
            rows={items}
            rowKey={(item) => adminText(item.id)}
            emptyMessage="No properties found."
            ariaLabel="Properties"
            hrefFor={(item) => `/admin/properties/${adminText(item.id, "")}`}
            actionLabel="Edit"
          />
        )}
      </div>
    </AdminPageShell>
  );
}
