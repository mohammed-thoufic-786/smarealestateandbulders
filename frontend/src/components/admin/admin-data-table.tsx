import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AdminDataTableColumn<T> {
  id: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  primary?: boolean;
  mobile?: boolean;
  className?: string;
}

interface AdminDataTableProps<T> {
  columns: AdminDataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  emptyMessage: string;
  ariaLabel: string;
  hrefFor?: (row: T) => string;
  actionLabel?: string;
  framed?: boolean;
}

export function AdminDataTable<T>({
  columns,
  rows,
  rowKey,
  emptyMessage,
  ariaLabel,
  hrefFor,
  actionLabel = "Open",
  framed = true,
}: AdminDataTableProps<T>) {
  const primaryColumn = columns.find((column) => column.primary) ?? columns[0];
  const secondaryColumns = columns.filter(
    (column) => column.id !== primaryColumn?.id && column.mobile !== false,
  );

  const wrapperClass = framed
    ? "min-w-0 overflow-hidden rounded-3xl border border-line bg-surface shadow-soft"
    : "min-w-0";

  if (rows.length === 0) {
    return (
      <div className={wrapperClass}>
        <p className="break-words px-5 py-8 text-body text-muted sm:px-6">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={wrapperClass}>
      <div className="hidden min-w-0 md:block">
        <table className="w-full table-fixed text-left text-sm">
          <caption className="sr-only">{ariaLabel}</caption>
          <thead className="bg-cream/60 text-xs uppercase tracking-wide text-muted">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.id}
                  scope="col"
                  className={cn(
                    "min-w-0 break-words px-4 py-3 font-semibold [overflow-wrap:anywhere] xl:px-6",
                    column.className,
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={rowKey(row)} className="transition-colors hover:bg-cream/40">
                {columns.map((column) => (
                  <td
                    key={column.id}
                    className={cn(
                      "min-w-0 break-words px-4 py-4 align-middle text-body text-primary [overflow-wrap:anywhere] xl:px-6",
                      column.className,
                    )}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="min-w-0 space-y-3 p-4 md:hidden">
        {rows.map((row) => (
          <article
            key={rowKey(row)}
            className="min-w-0 rounded-2xl border border-line bg-cream/30 p-4"
          >
            <div className="flex min-w-0 items-start justify-between gap-3">
              <div className="min-w-0 break-words font-semibold text-primary [overflow-wrap:anywhere]">
                {primaryColumn?.cell(row)}
              </div>
              {hrefFor ? (
                <Link
                  href={hrefFor(row)}
                  aria-label={`${actionLabel}: ${rowKey(row)}`}
                  className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-gold/40 bg-gold/10 px-3 text-xs font-semibold text-primary-deep"
                >
                  {actionLabel} <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              ) : null}
            </div>
            {secondaryColumns.length > 0 ? (
              <dl className="mt-3 grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
                {secondaryColumns.map((column) => (
                  <div key={column.id} className="min-w-0">
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                      {column.header}
                    </dt>
                    <dd className="mt-1 min-w-0 break-words text-sm text-primary [overflow-wrap:anywhere]">
                      {column.cell(row)}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  );
}
