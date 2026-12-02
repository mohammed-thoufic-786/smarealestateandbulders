"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Archive, CalendarClock, Loader2, Plus, Search, Trash2 } from "lucide-react";
import { useAdminAuth } from "@/components/admin/admin-auth-provider";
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
import { useToast } from "@/components/providers/app-providers";
import { adminApi, type AdminQuery, type AdminRecord } from "@/lib/admin-api";
import { adminDate, adminErrorMessage, adminText } from "@/lib/admin-format";

type BlogStatus = "DRAFT" | "SCHEDULED" | "PUBLISHED" | "ARCHIVED";

const STATUSES: BlogStatus[] = ["DRAFT", "SCHEDULED", "PUBLISHED", "ARCHIVED"];
const FREQUENCIES = ["DAILY", "WEEKLY", "MONTHLY", "CUSTOM"] as const;
const PAGE_SIZE = 20;
const EMPTY_COUNTS: Record<BlogStatus, number> = {
  DRAFT: 0,
  SCHEDULED: 0,
  PUBLISHED: 0,
  ARCHIVED: 0,
};

const badgeClasses: Record<BlogStatus, string> = {
  DRAFT: "border-line bg-cream text-muted",
  SCHEDULED: "border-gold/40 bg-gold/10 text-gold",
  PUBLISHED: "border-success/30 bg-success/10 text-success",
  ARCHIVED: "border-danger/30 bg-danger/10 text-danger",
};

function statusOf(record: AdminRecord): BlogStatus | "" {
  const status = adminText(record.status, "");
  return STATUSES.includes(status as BlogStatus) ? (status as BlogStatus) : "";
}

export default function AdminBlogPage() {
  const { user } = useAdminAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<AdminRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState<"ALL" | BlogStatus>("ALL");
  const [frequency, setFrequency] = useState("ALL");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [counts, setCounts] = useState<Record<BlogStatus, number>>(EMPTY_COUNTS);
  const [upcoming, setUpcoming] = useState<AdminRecord[]>([]);
  const [busyId, setBusyId] = useState("");
  const [version, setVersion] = useState(0);
  const canWrite = user?.role !== "STAFF";

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;

    const filters: AdminQuery = { page, limit: PAGE_SIZE };
    if (status !== "ALL") filters.status = status;
    if (frequency !== "ALL") filters.frequency = frequency;
    if (query) filters.q = query;

    Promise.all([
      adminApi.listBlogs(filters),
      Promise.all(
        STATUSES.map((value) =>
          adminApi
            .listBlogs({ status: value, limit: 1 })
            .then((result) => result.pagination?.total ?? result.items.length)
            .catch(() => 0),
        ),
      ),
      adminApi
        .listBlogs({ status: "SCHEDULED", limit: 5, sortBy: "scheduledFor", sortOrder: "asc" })
        .then((result) => result.items)
        .catch(() => []),
    ])
      .then(([result, statusTotals, scheduled]) => {
        if (!active) return;
        const pages = Math.max(1, result.pagination?.totalPages ?? 1);
        setItems(result.items);
        setTotal(result.pagination?.total ?? result.items.length);
        setTotalPages(pages);
        setCounts(
          STATUSES.reduce<Record<BlogStatus, number>>(
            (next, value, index) => ({ ...next, [value]: statusTotals[index] ?? 0 }),
            { ...EMPTY_COUNTS },
          ),
        );
        setUpcoming(scheduled);
        setError("");
        if (page > pages) setPage(pages);
      })
      .catch(() => {
        if (active) setError("Blog articles could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, status, frequency, query, version]);

  async function runAction(item: AdminRecord, action: "publish" | "unpublish" | "archive" | "delete") {
    const id = adminText(item.id, "");
    if (!id) return;
    const title = adminText(item.title, "this article");

    if (action === "delete" && !window.confirm(`Permanently delete “${title}”? This cannot be undone.`)) {
      return;
    }
    if (action === "archive" && !window.confirm(`Archive “${title}”? It will be hidden from the public blog.`)) {
      return;
    }

    setBusyId(id);
    try {
      if (action === "publish") await adminApi.publishBlog(id);
      if (action === "unpublish") await adminApi.unpublishBlog(id);
      if (action === "archive") await adminApi.archiveBlog(id);
      if (action === "delete") await adminApi.deleteBlog(id);
      toast(
        action === "delete"
          ? "Article deleted."
          : action === "publish"
            ? "Article published."
            : action === "unpublish"
              ? "Article unpublished."
              : "Article archived.",
        "success",
      );
      setVersion((value) => value + 1);
    } catch (caught) {
      toast(adminErrorMessage(caught, "The action could not be completed."), "error");
    } finally {
      setBusyId("");
    }
  }

  const columns: AdminDataTableColumn<AdminRecord>[] = [
    {
      id: "title",
      header: "Article",
      primary: true,
      cell: (item) => (
        <div className="min-w-0">
          <span className="break-words font-semibold text-primary [overflow-wrap:anywhere]">
            {adminText(item.title)}
          </span>
          <span className="mt-1 block break-words text-xs text-muted [overflow-wrap:anywhere]">
            /blog/{adminText(item.slug)}
          </span>
        </div>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: (item) => {
        const value = statusOf(item);
        if (!value) return adminText(item.status);
        return (
          <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${badgeClasses[value]}`}>
            {value}
          </span>
        );
      },
    },
    { id: "category", header: "Category", cell: (item) => adminText(item.category) },
    { id: "frequency", header: "Frequency", cell: (item) => adminText(item.frequency) },
    {
      id: "date",
      header: "Schedule",
      cell: (item) =>
        statusOf(item) === "SCHEDULED"
          ? adminDate(item.scheduledFor)
          : adminText(item.publishedAt, "") && statusOf(item) === "PUBLISHED"
            ? `Published ${adminDate(item.publishedAt)}`
            : "—",
    },
    { id: "updated", header: "Updated", cell: (item) => adminDate(item.updatedAt) },
    {
      id: "actions",
      header: "Manage",
      mobile: false,
      cell: (item) => {
        const id = adminText(item.id, "");
        const value = statusOf(item);
        const busy = busyId === id;
        return (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link href={`/admin/blog/${id}`} className="font-semibold text-primary-deep hover:text-gold">
              Edit
            </Link>
            {canWrite && value !== "PUBLISHED" && (
              <button
                type="button"
                onClick={() => void runAction(item, "publish")}
                disabled={busy}
                className="font-semibold text-primary-deep hover:text-gold disabled:opacity-50"
              >
                Publish
              </button>
            )}
            {canWrite && value === "PUBLISHED" && (
              <button
                type="button"
                onClick={() => void runAction(item, "unpublish")}
                disabled={busy}
                className="font-semibold text-muted hover:text-primary disabled:opacity-50"
              >
                Unpublish
              </button>
            )}
            {canWrite && value !== "ARCHIVED" && (
              <button
                type="button"
                onClick={() => void runAction(item, "archive")}
                disabled={busy}
                className="inline-flex items-center gap-1 font-semibold text-muted hover:text-primary disabled:opacity-50"
              >
                <Archive className="h-3.5 w-3.5" /> Archive
              </button>
            )}
            {canWrite && (
              <button
                type="button"
                onClick={() => void runAction(item, "delete")}
                disabled={busy}
                className="inline-flex items-center gap-1 font-semibold text-danger hover:text-danger/80 disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                Delete
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <AdminPageShell>
      <div className="min-w-0 space-y-8">
        <AdminPageHeader
          eyebrow="Content"
          title="Blog"
          description={`${total} articles in the content planner.`}
          actions={
            <Link href="/admin/blog/new" className="w-full sm:w-auto">
              <Button size="lg" className="w-full sm:w-auto">
                <Plus className="h-4 w-4" /> New article
              </Button>
            </Link>
          }
        />

        <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {STATUSES.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setStatus((current) => (current === value ? "ALL" : value));
                setPage(1);
              }}
              aria-pressed={status === value}
              className={`min-w-0 rounded-2xl border p-4 text-left transition-colors ${
                status === value ? "border-gold bg-gold/10" : "border-line bg-surface hover:border-gold/50"
              }`}
            >
              <span className="text-xs font-semibold uppercase tracking-wide text-muted">{value}</span>
              <span className="mt-2 block font-display text-3xl text-primary">{counts[value]}</span>
            </button>
          ))}
        </div>

        {upcoming.length > 0 && (
          <section className="min-w-0 rounded-3xl border border-line bg-surface p-5 shadow-soft">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-gold" aria-hidden="true" />
              <h2 className="font-semibold text-primary">Upcoming schedule</h2>
            </div>
            <ul className="mt-4 divide-y divide-line">
              {upcoming.map((item) => (
                <li key={adminText(item.id)} className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-3">
                  <Link
                    href={`/admin/blog/${adminText(item.id, "")}`}
                    className="min-w-0 break-words font-semibold text-primary hover:text-gold [overflow-wrap:anywhere]"
                  >
                    {adminText(item.title)}
                  </Link>
                  <span className="text-sm text-muted">{adminDate(item.scheduledFor)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <AdminFilterBar
          onSubmit={(event) => event.preventDefault()}
          className="sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_180px_180px_auto]"
        >
          <Input
            label="Search"
            name="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Title, slug, category, or keyword"
          />
          <Select
            label="Status"
            name="statusFilter"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as "ALL" | BlogStatus);
              setPage(1);
            }}
          >
            <option value="ALL">All statuses</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
          <Select
            label="Frequency"
            name="frequencyFilter"
            value={frequency}
            onChange={(event) => {
              setFrequency(event.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">All frequencies</option>
            {FREQUENCIES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
          <Button
            type="button"
            variant="secondary"
            size="lg"
            className="w-full self-end xl:w-auto"
            onClick={() => {
              setSearch("");
              setQuery("");
              setStatus("ALL");
              setFrequency("ALL");
              setPage(1);
            }}
          >
            <Search className="h-4 w-4" /> Reset
          </Button>
        </AdminFilterBar>

        {error && <AdminStateMessage title="Load failed" message={error} tone="error" />}
        {loading ? (
          <AdminStateMessage title="Loading articles" message="Fetching the content planner." />
        ) : (
          <>
            <AdminDataTable
              columns={columns}
              rows={items}
              rowKey={(item) => adminText(item.id)}
              emptyMessage="No articles match these filters."
              ariaLabel="Blog articles"
              hrefFor={(item) => `/admin/blog/${adminText(item.id, "")}`}
              actionLabel="Edit"
            />
            {totalPages > 1 && (
              <nav
                aria-label="Blog pagination"
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4"
              >
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  disabled={page <= 1 || loading}
                >
                  Previous
                </Button>
                <span className="text-sm text-muted">
                  Page {page} of {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                  disabled={page >= totalPages || loading}
                >
                  Next
                </Button>
              </nav>
            )}
          </>
        )}
      </div>
    </AdminPageShell>
  );
}
