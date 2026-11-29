"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import {
  AdminDataTable,
  type AdminDataTableColumn,
} from "@/components/admin/admin-data-table";
import { AdminFilterBar } from "@/components/admin/admin-filter-bar";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { AdminStateMessage } from "@/components/admin/admin-shell";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { adminApi, type AdminRecord } from "@/lib/admin-api";
import { adminDate, adminText } from "@/lib/admin-format";

const statuses = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "CONVERTED", "LOST"];

export default function AdminLeadsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [applied, setApplied] = useState({ search: "", status: "" });
  const [items, setItems] = useState<AdminRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    adminApi
      .listLeads({ q: applied.search || undefined, status: applied.status || undefined })
      .then((result) => {
        if (!active) return;
        setItems(result.items);
        setTotal(result.pagination?.total ?? result.items.length);
        setError("");
      })
      .catch(() => {
        if (active) setError("Leads could not be loaded.");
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
      id: "customer",
      header: "Customer",
      primary: true,
      cell: (item) => (
        <span className="break-words font-semibold text-primary [overflow-wrap:anywhere]">
          {adminText(item.customerName)}
        </span>
      ),
    },
    { id: "status", header: "Status", cell: (item) => adminText(item.status) },
    { id: "priority", header: "Priority", cell: (item) => adminText(item.priority) },
    { id: "source", header: "Source", cell: (item) => adminText(item.source) },
    { id: "created", header: "Created", cell: (item) => adminDate(item.createdAt) },
    {
      id: "actions",
      header: "",
      mobile: false,
      cell: (item) => (
        <Link
          href={`/admin/leads/${adminText(item.id, "")}`}
          className="font-semibold text-primary-deep hover:text-gold"
        >
          Open
        </Link>
      ),
    },
  ];

  return (
    <AdminPageShell>
      <div className="min-w-0 space-y-8">
        <AdminPageHeader
          eyebrow="Pipeline"
          title="Leads"
          description={`${total} records in the sales pipeline.`}
        />

        <AdminFilterBar
          onSubmit={(event) => {
            event.preventDefault();
            setLoading(true);
            setApplied({ search: search.trim(), status });
          }}
          className="sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(10rem,220px)_auto]"
        >
          <Input
            label="Search"
            name="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name, phone, or email"
          />
          <Select
            label="Status"
            name="status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">All statuses</option>
            {statuses.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
          <div className="flex min-w-0 items-end sm:col-span-2 lg:col-span-1">
            <Button type="submit" variant="secondary" size="lg" className="w-full sm:w-auto">
              <Search className="h-4 w-4" /> Filter
            </Button>
          </div>
        </AdminFilterBar>

        {error && <AdminStateMessage title="Load failed" message={error} tone="error" />}
        {loading ? (
          <AdminStateMessage title="Loading leads" message="Fetching the latest pipeline." />
        ) : (
          <AdminDataTable
            columns={columns}
            rows={items}
            rowKey={(item) => adminText(item.id)}
            emptyMessage="No leads found."
            ariaLabel="Leads"
            hrefFor={(item) => `/admin/leads/${adminText(item.id, "")}`}
          />
        )}
      </div>
    </AdminPageShell>
  );
}
