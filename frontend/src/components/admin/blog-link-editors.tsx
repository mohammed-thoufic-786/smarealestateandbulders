"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";

export type LinkStatus = "SUGGESTED" | "PLANNED" | "APPLIED" | "VERIFIED" | "SKIPPED";

export interface InternalLinkRow {
  sourcePage: string;
  targetUrl: string;
  anchorText: string;
  reason: string;
  status: LinkStatus;
}

export interface ExternalLinkRow {
  url: string;
  siteName: string;
  anchorText: string;
  purpose: string;
  trusted: boolean;
  status: LinkStatus;
}

const STATUSES: LinkStatus[] = ["SUGGESTED", "PLANNED", "APPLIED", "VERIFIED", "SKIPPED"];

export function emptyInternalLink(): InternalLinkRow {
  return { sourcePage: "", targetUrl: "", anchorText: "", reason: "", status: "SUGGESTED" };
}

export function emptyExternalLink(): ExternalLinkRow {
  return { url: "", siteName: "", anchorText: "", purpose: "", trusted: false, status: "SUGGESTED" };
}

function StatusSelect({
  id,
  value,
  onChange,
}: {
  id: string;
  value: LinkStatus;
  onChange: (value: LinkStatus) => void;
}) {
  return (
    <Select
      label="Status"
      name={id}
      value={value}
      onChange={(event) => onChange(event.target.value as LinkStatus)}
    >
      {STATUSES.map((status) => (
        <option key={status} value={status}>
          {status}
        </option>
      ))}
    </Select>
  );
}

export function InternalLinksEditor({
  legend,
  description,
  rows,
  onChange,
  suggestions,
  showSourcePage = false,
}: {
  legend: string;
  description: string;
  rows: InternalLinkRow[];
  onChange: (rows: InternalLinkRow[]) => void;
  suggestions?: { targetUrl: string; anchorText: string; reason?: string }[];
  showSourcePage?: boolean;
}) {
  function update(index: number, patch: Partial<InternalLinkRow>) {
    onChange(rows.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)));
  }

  function addSuggestion(suggestion: {
    targetUrl: string;
    anchorText: string;
    reason?: string;
  }) {
    if (rows.some((row) => row.targetUrl === suggestion.targetUrl)) return;
    onChange([
      ...rows,
      {
        sourcePage: "",
        targetUrl: suggestion.targetUrl,
        anchorText: suggestion.anchorText,
        reason: suggestion.reason ?? "",
        status: "PLANNED",
      },
    ]);
  }

  return (
    <fieldset className="min-w-0 rounded-2xl border border-line bg-cream/30 p-5">
      <legend className="px-1 font-semibold text-primary">{legend}</legend>
      <p className="mt-1 text-sm text-muted">{description}</p>

      {suggestions && suggestions.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {suggestions.map((suggestion) => {
            const added = rows.some((row) => row.targetUrl === suggestion.targetUrl);
            return (
              <Button
                key={suggestion.targetUrl}
                type="button"
                variant="outline"
                size="sm"
                disabled={added}
                onClick={() => addSuggestion(suggestion)}
                className="h-auto max-w-full min-h-9 py-2 text-left [white-space:normal]"
              >
                <Plus className="h-3.5 w-3.5" />
                {added ? "Added" : suggestion.anchorText}
              </Button>
            );
          })}
        </div>
      )}

      <div className="mt-4 space-y-4">
        {rows.map((row, index) => (
          <div key={index} className="min-w-0 rounded-xl border border-line bg-surface p-4">
            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              {showSourcePage && (
                <Input
                  label="Source page"
                  name={`internal-source-${index}`}
                  value={row.sourcePage}
                  onChange={(event) => update(index, { sourcePage: event.target.value })}
                  placeholder="/blog/another-article"
                />
              )}
              <Input
                label="Target URL"
                name={`internal-target-${index}`}
                value={row.targetUrl}
                onChange={(event) => update(index, { targetUrl: event.target.value })}
                placeholder="/buy or /property/kurunji-garden"
              />
              <Input
                label="Anchor text"
                name={`internal-anchor-${index}`}
                value={row.anchorText}
                onChange={(event) => update(index, { anchorText: event.target.value })}
                placeholder="View All Properties"
              />
              <StatusSelect
                id={`internal-status-${index}`}
                value={row.status}
                onChange={(status) => update(index, { status })}
              />
            </div>
            <div className="mt-3">
              <Input
                label="Reason (optional)"
                name={`internal-reason-${index}`}
                value={row.reason}
                onChange={(event) => update(index, { reason: event.target.value })}
                placeholder="Why this link helps the reader"
              />
            </div>
            <div className="mt-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onChange(rows.filter((_, rowIndex) => rowIndex !== index))}
                className="text-danger hover:bg-danger/10"
              >
                <Trash2 className="h-4 w-4" /> Remove link
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-4"
        onClick={() => onChange([...rows, emptyInternalLink()])}
      >
        <Plus className="h-4 w-4" /> Add internal link
      </Button>
    </fieldset>
  );
}

export function ExternalLinksEditor({
  rows,
  onChange,
}: {
  rows: ExternalLinkRow[];
  onChange: (rows: ExternalLinkRow[]) => void;
}) {
  function update(index: number, patch: Partial<ExternalLinkRow>) {
    onChange(rows.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)));
  }

  return (
    <fieldset className="min-w-0 rounded-2xl border border-line bg-cream/30 p-5">
      <legend className="px-1 font-semibold text-primary">External links</legend>
      <p className="mt-1 text-sm text-muted">
        Record references you cite. Only mark a source as trusted after you have verified it. Do not
        add a source unless you have a real URL.
      </p>

      <div className="mt-4 space-y-4">
        {rows.map((row, index) => (
          <div key={index} className="min-w-0 rounded-xl border border-line bg-surface p-4">
            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              <Input
                label="URL"
                name={`external-url-${index}`}
                value={row.url}
                onChange={(event) => update(index, { url: event.target.value })}
                placeholder="https://…"
              />
              <Input
                label="Site name"
                name={`external-site-${index}`}
                value={row.siteName}
                onChange={(event) => update(index, { siteName: event.target.value })}
                placeholder="Organisation or publication"
              />
              <Input
                label="Anchor text"
                name={`external-anchor-${index}`}
                value={row.anchorText}
                onChange={(event) => update(index, { anchorText: event.target.value })}
              />
              <StatusSelect
                id={`external-status-${index}`}
                value={row.status}
                onChange={(status) => update(index, { status })}
              />
            </div>
            <div className="mt-3">
              <Input
                label="Purpose (optional)"
                name={`external-purpose-${index}`}
                value={row.purpose}
                onChange={(event) => update(index, { purpose: event.target.value })}
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
                <input
                  type="checkbox"
                  checked={row.trusted}
                  onChange={(event) => update(index, { trusted: event.target.checked })}
                  className="h-4 w-4 accent-[#C6A052]"
                />
                Verified trusted source
              </label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onChange(rows.filter((_, rowIndex) => rowIndex !== index))}
                className="text-danger hover:bg-danger/10"
              >
                <Trash2 className="h-4 w-4" /> Remove
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-4"
        onClick={() => onChange([...rows, emptyExternalLink()])}
      >
        <Plus className="h-4 w-4" /> Add external link
      </Button>
    </fieldset>
  );
}
