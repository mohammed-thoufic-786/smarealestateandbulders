"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, Building2, FileText, UserRound } from "lucide-react";
import {
  AdminDataTable,
  type AdminDataTableColumn,
} from "@/components/admin/admin-data-table";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminStateMessage } from "@/components/admin/admin-shell";
import { ENQUIRY_REFRESH_KEY } from "@/lib/enquiry";
import {
  adminApi,
  type AdminRecord,
  type DashboardSummary,
} from "@/lib/admin-api";

interface DashboardTableRow {
  id: string;
  primary: React.ReactNode;
  cells: Record<string, React.ReactNode>;
}

function text(value: unknown, fallback = "—"): string {
  if (typeof value === "string" && value.trim()) return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return fallback;
}

function dateText(value: unknown): string {
  const raw = text(value, "");
  if (!raw) return "—";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function statusClass(value: unknown): string {
  const status = text(value, "").toUpperCase();
  if (["PUBLISHED", "CONVERTED", "QUALIFIED", "AVAILABLE"].includes(status)) {
    return "border-primary/20 bg-primary/5 text-primary";
  }
  if (["NEW", "DRAFT", "CONTACTED", "PROPOSAL"].includes(status)) {
    return "border-gold/30 bg-gold/10 text-primary-deep";
  }
  if (["ARCHIVED", "LOST", "UNAVAILABLE"].includes(status)) {
    return "border-line bg-cream text-muted";
  }
  return "border-line bg-surface text-body";
}

function StatusPill({ value }: { value: unknown }) {
  return (
    <span
      className={`inline-flex max-w-full break-words rounded-full border px-2.5 py-1 text-[11px] [overflow-wrap:anywhere] sm:px-3 sm:text-xs ${statusClass(value)}`}
    >
      {text(value)}
    </span>
  );
}

function StatCard({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: number;
  detail: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-6">
      <div className="flex min-w-0 items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="break-words text-sm font-semibold text-muted">{label}</p>
          <p className="mt-2 break-words font-display text-3xl text-primary sm:text-4xl">{value}</p>
        </div>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary-deep/5 text-primary-deep">
          {icon}
        </span>
      </div>
      <p className="mt-3 break-words text-sm text-muted [overflow-wrap:anywhere]">{detail}</p>
    </div>
  );
}

function RecordTable({
  title,
  columns,
  rows,
  emptyMessage,
}: {
  title: string;
  columns: string[];
  rows: React.ReactNode[][];
  emptyMessage: string;
}) {
  const data: DashboardTableRow[] = rows.map((row, index) => ({
    id: String(index),
    primary: row[0],
    cells: Object.fromEntries(
      columns.slice(1).map((header, cellIndex) => [header, row[cellIndex + 1]]),
    ),
  }));
  const tableColumns: AdminDataTableColumn<DashboardTableRow>[] = [
    {
      id: "primary",
      header: columns[0] ?? "",
      primary: true,
      cell: (row) => row.primary,
      className: "font-semibold text-primary",
    },
    ...columns.slice(1).map((header, index) => ({
      id: `cell-${index}`,
      header,
      cell: (row: DashboardTableRow) => row.cells[header] ?? null,
    })),
  ];

  return (
    <section className="min-w-0 overflow-hidden rounded-3xl border border-line bg-surface shadow-soft">
      <header className="min-w-0 border-b border-line px-5 py-4 sm:px-6 sm:py-5">
        <h2 className="break-words font-display text-xl text-primary">{title}</h2>
      </header>
      <AdminDataTable
        columns={tableColumns}
        rows={data}
        rowKey={(row) => row.id}
        emptyMessage={emptyMessage}
        ariaLabel={title}
        framed={false}
      />
    </section>
  );
}

export function AdminDashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [properties, setProperties] = useState<AdminRecord[]>([]);
  const [leads, setLeads] = useState<AdminRecord[]>([]);
  const [enquiries, setEnquiries] = useState<AdminRecord[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const load = () => {
      Promise.allSettled([
        adminApi.dashboard(),
        adminApi.properties(),
        adminApi.leads(),
        adminApi.enquiries(),
      ]).then(([summaryResult, propertiesResult, leadsResult, enquiriesResult]) => {
        if (!active) return;
        const failed: string[] = [];
        if (summaryResult.status === "fulfilled") setSummary(summaryResult.value);
        else failed.push("Summary data could not be loaded.");
        if (propertiesResult.status === "fulfilled") setProperties(propertiesResult.value.items);
        else failed.push("Properties could not be loaded.");
        if (leadsResult.status === "fulfilled") setLeads(leadsResult.value.items);
        else failed.push("Leads could not be loaded.");
        if (enquiriesResult.status === "fulfilled") setEnquiries(enquiriesResult.value.items);
        else failed.push("Enquiries could not be loaded.");
        setErrors(failed);
        setLoading(false);
      });
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key === ENQUIRY_REFRESH_KEY) load();
    };
    const onFocus = () => load();

    load();
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocus);

    return () => {
      active = false;
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  if (loading) {
    return <AdminStateMessage title="Loading dashboard" message="Fetching the latest admin data." />;
  }

  return (
    <div className="min-w-0 space-y-8">
      <AdminPageHeader
        eyebrow="Console"
        title="Dashboard overview"
        description="Live counts and recent activity from MongoDB."
      />

      {errors.length > 0 && (
        <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-danger/30 bg-danger/5 px-4 py-4 sm:px-5" role="alert">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
          <div className="min-w-0">
            <p className="break-words font-semibold text-primary">Some data could not be loaded</p>
            <ul className="mt-1 list-disc space-y-1 break-words pl-5 text-sm text-muted [overflow-wrap:anywhere]">
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {summary ? (
        <section className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Properties"
            value={summary.properties.total}
            detail={`${summary.properties.published} published · ${summary.properties.draft} drafts`}
            icon={<Building2 className="h-5 w-5" />}
          />
          <StatCard
            label="New enquiries"
            value={summary.enquiries.new}
            detail={`${summary.enquiries.total} total enquiries`}
            icon={<FileText className="h-5 w-5" />}
          />
          <StatCard
            label="New leads"
            value={summary.leads.new}
            detail={`${summary.leads.total} total leads`}
            icon={<UserRound className="h-5 w-5" />}
          />
          <StatCard
            label="Archived properties"
            value={summary.properties.archived}
            detail="Hidden from public listings"
            icon={<Building2 className="h-5 w-5" />}
          />
        </section>
      ) : null}

      <div className="grid min-w-0 gap-6 xl:grid-cols-2">
        <RecordTable
          title="Recent properties"
          columns={["Property", "City", "Status"]}
          rows={properties.map((item) => [
            text(item.title),
            text(item.city),
            <StatusPill key="status" value={item.publicationStatus} />,
          ])}
          emptyMessage="No properties have been added yet."
        />
        <RecordTable
          title="Recent leads"
          columns={["Customer", "Status", "Created"]}
          rows={leads.map((item) => [
            text(item.customerName),
            <StatusPill key="status" value={item.status} />,
            dateText(item.createdAt),
          ])}
          emptyMessage="No leads have been recorded yet."
        />
      </div>

      <div className="grid min-w-0 gap-6 xl:grid-cols-2">
        <RecordTable
          title="Recent enquiries"
          columns={["Customer", "Phone", "Property", "Status", "Created"]}
          rows={enquiries.map((item) => [
            text(item.id) ? (
              <Link
                key="customer"
                href={`/admin/enquiries/${text(item.id, "")}`}
                className="break-words font-semibold text-primary-deep hover:text-gold [overflow-wrap:anywhere]"
              >
                {text(item.customerName)}
              </Link>
            ) : (
              text(item.customerName)
            ),
            text(item.phone),
            text(item.propertyTitle),
            <StatusPill key="status" value={item.enquiryStatus} />,
            dateText(item.createdAt),
          ])}
          emptyMessage="No enquiries have been recorded yet."
        />
        <RecordTable
          title="Recent activity"
          columns={["Action", "Target", "When"]}
          rows={(summary?.recentActivity ?? []).map((item) => [
            text(item.action),
            text(item.targetType),
            dateText(item.createdAt),
          ])}
          emptyMessage="No admin activity recorded yet."
        />
      </div>
    </div>
  );
}
