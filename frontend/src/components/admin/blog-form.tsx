"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Eye, Loader2, Wand2 } from "lucide-react";
import { MarkdownContent } from "@/components/blog/markdown-content";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/providers/app-providers";
import { adminApi, type AdminPayload, type AdminRecord } from "@/lib/admin-api";
import { adminDate, adminErrorMessage, adminText, toDateTimeLocal } from "@/lib/admin-format";
import { extractHeadings, isAllowedBlogImageUrl, stripMarkdownInline } from "@/lib/blog";
import { SITE } from "@/lib/site";
import {
  BlogCoverPicker,
  type BlogCoverValue,
} from "./blog-cover-picker";
import {
  ExternalLinksEditor,
  InternalLinksEditor,
  type ExternalLinkRow,
  type InternalLinkRow,
  type LinkStatus,
} from "./blog-link-editors";

type BlogStatus = "DRAFT" | "SCHEDULED" | "PUBLISHED" | "ARCHIVED";
type Frequency = "DAILY" | "WEEKLY" | "MONTHLY" | "CUSTOM";

interface FormState {
  title: string;
  slug: string;
  summary: string;
  content: string;
  author: string;
  category: string;
  tags: string;
  focusKeyword: string;
  secondaryKeywords: string;
  seoTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  status: BlogStatus;
  frequency: Frequency;
  scheduledFor: string;
}

const STATUSES: BlogStatus[] = ["DRAFT", "SCHEDULED", "PUBLISHED", "ARCHIVED"];
const FREQUENCIES: Frequency[] = ["DAILY", "WEEKLY", "MONTHLY", "CUSTOM"];
const LINK_STATUSES = new Set<LinkStatus>(["SUGGESTED", "PLANNED", "APPLIED", "VERIFIED", "SKIPPED"]);

const INTERNAL_SUGGESTIONS = [
  { targetUrl: "/buy", anchorText: "View All Properties", reason: "Send readers to the live catalogue." },
  { targetUrl: "/property/kurunji-garden", anchorText: "Kurunji Garden", reason: "Official plotted development in Villupuram." },
  { targetUrl: "/property/sma-garden", anchorText: "S.M.A Garden", reason: "Official plotted development near Orathur." },
  { targetUrl: "/property/kmb-garden", anchorText: "K.M.B Garden", reason: "Official plotted development in Omalur." },
  { targetUrl: "/property/prestige-garden", anchorText: "Prestige Garden", reason: "Official plotted development in Karipatti." },
  { targetUrl: "/locations/villupuram", anchorText: "Property in Villupuram", reason: "Location landing page for Villupuram." },
  { targetUrl: "/locations/salem", anchorText: "Property in Salem", reason: "Location landing page for Salem." },
  { targetUrl: "/about", anchorText: "About SMA REALESTATE AND BUILDERS", reason: "Company background and approach." },
  { targetUrl: "/contact", anchorText: "Contact the team", reason: "Direct contact page." },
  { targetUrl: "/faq", anchorText: "Property buying FAQs", reason: "Answers common buying questions." },
];

function raw(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return "";
}

function initialCover(record?: AdminRecord): BlogCoverValue {
  const cover = record?.coverImage;
  if (cover && typeof cover === "object") {
    const image = cover as AdminRecord;
    return {
      url: raw(image.url),
      alt: raw(image.alt),
      publicId: raw(image.publicId) || undefined,
    };
  }
  return { url: "", alt: "" };
}

function initialLinks(record: AdminRecord | undefined, key: "internalLinks" | "inboundLinks" | "externalLinks") {
  const value = record?.[key];
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is AdminRecord => Boolean(item) && typeof item === "object");
}

function toInternalRows(record: AdminRecord | undefined, key: "internalLinks" | "inboundLinks"): InternalLinkRow[] {
  return initialLinks(record, key).map((item) => {
    const status = raw(item.status) as LinkStatus;
    return {
      sourcePage: raw(item.sourcePage),
      targetUrl: raw(item.targetUrl),
      anchorText: raw(item.anchorText),
      reason: raw(item.reason),
      status: LINK_STATUSES.has(status) ? status : "SUGGESTED",
    };
  });
}

function toExternalRows(record?: AdminRecord): ExternalLinkRow[] {
  return initialLinks(record, "externalLinks").map((item) => {
    const status = raw(item.status) as LinkStatus;
    return {
      url: raw(item.url),
      siteName: raw(item.siteName),
      anchorText: raw(item.anchorText),
      purpose: raw(item.purpose),
      trusted: item.trusted === true,
      status: LINK_STATUSES.has(status) ? status : "SUGGESTED",
    };
  });
}

function initialState(record?: AdminRecord): FormState {
  const status = raw(record?.status) as BlogStatus;
  const frequency = raw(record?.frequency) as Frequency;
  return {
    title: raw(record?.title),
    slug: raw(record?.slug),
    summary: raw(record?.summary),
    content: raw(record?.content),
    author: raw(record?.author) || SITE.name,
    category: raw(record?.category),
    tags: Array.isArray(record?.tags) ? record.tags.map(raw).join(", ") : "",
    focusKeyword: raw(record?.focusKeyword),
    secondaryKeywords: Array.isArray(record?.secondaryKeywords)
      ? record.secondaryKeywords.map(raw).join(", ")
      : "",
    seoTitle: raw(record?.seoTitle),
    metaDescription: raw(record?.metaDescription),
    canonicalUrl: raw(record?.canonicalUrl),
    ogTitle: raw(record?.ogTitle),
    ogDescription: raw(record?.ogDescription),
    status: STATUSES.includes(status) ? status : "DRAFT",
    frequency: FREQUENCIES.includes(frequency) ? frequency : "CUSTOM",
    scheduledFor: toDateTimeLocal(record?.scheduledFor),
  };
}

function splitList(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 70);
}

function countOccurrences(haystack: string, needle: string): number {
  if (!needle.trim()) return 0;
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return (haystack.match(new RegExp(escaped, "gi")) ?? []).length;
}

function wordCount(value: string): number {
  return stripMarkdownInline(value).split(/\s+/).filter(Boolean).length;
}

function readingMinutes(value: string): number {
  return Math.max(1, Math.min(120, Math.ceil(wordCount(value) / 200)));
}

function optional(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

export function BlogForm({ initial, mode }: { initial?: AdminRecord; mode: "create" | "edit" }) {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = useState<FormState>(() => initialState(initial));
  const [cover, setCover] = useState<BlogCoverValue>(() => initialCover(initial));
  const [internalLinks, setInternalLinks] = useState<InternalLinkRow[]>(() =>
    toInternalRows(initial, "internalLinks"),
  );
  const [inboundLinks, setInboundLinks] = useState<InternalLinkRow[]>(() =>
    toInternalRows(initial, "inboundLinks"),
  );
  const [externalLinks, setExternalLinks] = useState<ExternalLinkRow[]>(() =>
    toExternalRows(initial),
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  const analysis = useMemo(() => {
    const keyword = form.focusKeyword.trim();
    const content = form.content;
    const words = wordCount(content);
    const occurrences = countOccurrences(content, keyword);
    const headings = extractHeadings(content);
    const density = words > 0 ? (occurrences / words) * 100 : 0;
    const metaLength = form.metaDescription.trim().length;

    const checks = [
      { label: "Focus keyword is set", pass: keyword.length > 1 },
      { label: "Keyword appears in the title", pass: Boolean(keyword) && form.title.toLowerCase().includes(keyword.toLowerCase()) },
      { label: "Keyword appears in the summary", pass: Boolean(keyword) && form.summary.toLowerCase().includes(keyword.toLowerCase()) },
      { label: "Keyword appears in a heading", pass: Boolean(keyword) && headings.some((heading) => heading.text.toLowerCase().includes(keyword.toLowerCase())) },
      { label: "Keyword appears in the meta description", pass: Boolean(keyword) && form.metaDescription.toLowerCase().includes(keyword.toLowerCase()) },
      { label: "Article has 300+ words", pass: words >= 300 },
      { label: "Meta description is 120–160 characters", pass: metaLength >= 120 && metaLength <= 160 },
      { label: "SEO title is 70 characters or fewer", pass: !form.seoTitle.trim() || form.seoTitle.trim().length <= 70 },
    ];

    return {
      words,
      occurrences,
      density,
      headings,
      checks,
      passed: checks.filter((check) => check.pass).length,
    };
  }, [
    form.focusKeyword,
    form.content,
    form.metaDescription,
    form.seoTitle,
    form.summary,
    form.title,
  ]);

  function buildPayload(status: BlogStatus): AdminPayload {
    if (status === "SCHEDULED" && !form.scheduledFor) {
      throw new Error("Choose a date and time before scheduling this article.");
    }

    if (cover.url.trim() && !isAllowedBlogImageUrl(cover.url)) {
      throw new Error(
        "Use a site-relative path or an HTTPS image hosted on res.cloudinary.com for the cover image.",
      );
    }

    const payload: AdminPayload = {
      title: form.title.trim(),
      summary: form.summary.trim(),
      content: form.content,
      author: form.author.trim(),
      category: form.category.trim(),
      tags: splitList(form.tags),
      focusKeyword: form.focusKeyword.trim(),
      secondaryKeywords: splitList(form.secondaryKeywords),
      status,
      frequency: form.frequency,
      readingMinutes: readingMinutes(form.content),
      internalLinks: internalLinks
        .filter((row) => row.targetUrl.trim() && row.anchorText.trim())
        .map((row) => ({
          ...(row.sourcePage.trim() ? { sourcePage: row.sourcePage.trim() } : {}),
          targetUrl: row.targetUrl.trim(),
          anchorText: row.anchorText.trim(),
          ...(row.reason.trim() ? { reason: row.reason.trim() } : {}),
          status: row.status,
        })),
      inboundLinks: inboundLinks
        .filter((row) => row.targetUrl.trim() && row.anchorText.trim())
        .map((row) => ({
          ...(row.sourcePage.trim() ? { sourcePage: row.sourcePage.trim() } : {}),
          targetUrl: row.targetUrl.trim(),
          anchorText: row.anchorText.trim(),
          ...(row.reason.trim() ? { reason: row.reason.trim() } : {}),
          status: row.status,
        })),
      externalLinks: externalLinks
        .filter((row) => row.url.trim() && row.anchorText.trim())
        .map((row) => ({
          url: row.url.trim(),
          ...(row.siteName.trim() ? { siteName: row.siteName.trim() } : {}),
          anchorText: row.anchorText.trim(),
          ...(row.purpose.trim() ? { purpose: row.purpose.trim() } : {}),
          trusted: row.trusted,
          status: row.status,
        })),
    };

    const optionalStrings: Array<[string, string]> = [
      ["slug", form.slug],
      ["seoTitle", form.seoTitle],
      ["metaDescription", form.metaDescription],
      ["canonicalUrl", form.canonicalUrl],
      ["ogTitle", form.ogTitle],
      ["ogDescription", form.ogDescription],
    ];
    for (const [key, value] of optionalStrings) {
      const trimmed = optional(value);
      if (trimmed) payload[key] = trimmed;
    }

    if (status === "SCHEDULED") {
      payload.scheduledFor = new Date(form.scheduledFor).toISOString();
    }

    if (cover.url.trim()) {
      payload.coverImage = {
        url: cover.url.trim(),
        alt: cover.alt.trim() || form.title.trim() || "Article cover",
        ...(cover.publicId ? { publicId: cover.publicId } : {}),
      };
    }

    return payload;
  }

  async function save(status: BlogStatus) {
    setError("");
    setSaving(true);
    update("status", status);

    let payload: AdminPayload;
    try {
      payload = buildPayload(status);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The article could not be saved.");
      setSaving(false);
      return;
    }

    try {
      if (mode === "edit" && initial?.id) {
        await adminApi.updateBlog(String(initial.id), payload);
        toast("Article saved.", "success");
        router.refresh();
      } else {
        const created = await adminApi.createBlog(payload);
        toast("Article created.", "success");
        const id = adminText(created.id, "");
        if (id) {
          router.replace(`/admin/blog/${id}`);
          router.refresh();
        } else {
          router.push("/admin/blog");
          router.refresh();
        }
      }
    } catch (caught) {
      setError(adminErrorMessage(caught, "The article could not be saved."));
    } finally {
      setSaving(false);
    }
  }

  const statusHint =
    form.status === "SCHEDULED" && form.scheduledFor
      ? `Scheduled for ${new Date(form.scheduledFor).toLocaleString("en-IN")}`
      : form.status === "PUBLISHED"
        ? "Visible on the public blog immediately."
        : form.status === "ARCHIVED"
          ? "Hidden from the public blog and sitemap."
          : "Saved privately until published.";

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void save(form.status);
      }}
      className="space-y-6"
    >
      <section className="min-w-0 rounded-2xl border border-line bg-cream/30 p-5">
        <h2 className="font-semibold text-primary">Article</h2>
        <div className="mt-4 grid min-w-0 gap-5 sm:grid-cols-2">
          <Input
            label="Title"
            name="title"
            required
            minLength={5}
            maxLength={180}
            value={form.title}
            onChange={(event) => update("title", event.target.value)}
          />
          <div className="flex min-w-0 items-end gap-2">
            <Input
              label="Slug (optional)"
              name="slug"
              value={form.slug}
              onChange={(event) => update("slug", event.target.value)}
              placeholder="generated-from-title"
              hint="Leave blank to generate from the title."
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mb-6"
              onClick={() => update("slug", slugify(form.title))}
              disabled={!form.title.trim()}
            >
              <Wand2 className="h-4 w-4" /> Generate
            </Button>
          </div>
          <Input
            label="Author"
            name="author"
            required
            value={form.author}
            onChange={(event) => update("author", event.target.value)}
          />
          <Input
            label="Category"
            name="category"
            required
            value={form.category}
            onChange={(event) => update("category", event.target.value)}
            placeholder="Buying guides"
          />
          <Input
            label="Tags"
            name="tags"
            value={form.tags}
            onChange={(event) => update("tags", event.target.value)}
            hint="Comma-separated."
          />
          <Input
            label="Focus keyword"
            name="focusKeyword"
            required
            value={form.focusKeyword}
            onChange={(event) => update("focusKeyword", event.target.value)}
            placeholder="plots for sale in Villupuram"
          />
          <Input
            label="Secondary keywords"
            name="secondaryKeywords"
            value={form.secondaryKeywords}
            onChange={(event) => update("secondaryKeywords", event.target.value)}
            hint="Comma-separated."
          />
        </div>
        <div className="mt-5">
          <Textarea
            label="Summary"
            name="summary"
            required
            minLength={10}
            maxLength={320}
            value={form.summary}
            onChange={(event) => update("summary", event.target.value)}
          />
          <p className="mt-1.5 text-sm text-muted">
            {form.summary.trim().length}/320 characters. Used on cards and as a fallback description.
          </p>
        </div>
      </section>

      <section className="min-w-0 rounded-2xl border border-line bg-cream/30 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-primary">Content</h2>
            <p className="mt-1 text-sm text-muted">
              Markdown is supported: headings, lists, bold, italic, links and quotes. Raw HTML is
              shown as text.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => setPreview((value) => !value)}>
            <Eye className="h-4 w-4" /> {preview ? "Edit content" : "Preview content"}
          </Button>
        </div>

        <div className="mt-4">
          {preview ? (
            <div className="min-h-64 rounded-xl border border-line bg-surface p-5">
              {form.content.trim() ? (
                <MarkdownContent content={form.content} />
              ) : (
                <p className="text-sm text-muted">Nothing to preview yet.</p>
              )}
            </div>
          ) : (
            <Textarea
              label="Article content"
              name="content"
              required
              minLength={50}
              value={form.content}
              onChange={(event) => update("content", event.target.value)}
              className="min-h-[340px] font-mono text-sm"
            />
          )}
        </div>
        <p className="mt-2 text-sm text-muted">
          {analysis.words} words · about {readingMinutes(form.content)} min read · {analysis.occurrences}{" "}
          keyword {analysis.occurrences === 1 ? "mention" : "mentions"}
        </p>
      </section>

      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="min-w-0 space-y-6">
          <BlogCoverPicker
            value={cover}
            onChange={setCover}
            titleFallback={form.title || "Article cover image"}
          />

          <InternalLinksEditor
            legend="Internal links"
            description="Link this article to relevant pages on the site and track whether each suggestion has been applied."
            rows={internalLinks}
            onChange={setInternalLinks}
            suggestions={INTERNAL_SUGGESTIONS}
          />

          <InternalLinksEditor
            legend="Inbound links"
            description="Plan links from other pages to this article. Record the source page and anchor text so the plan can be actioned."
            rows={inboundLinks}
            onChange={setInboundLinks}
            showSourcePage
          />

          <ExternalLinksEditor rows={externalLinks} onChange={setExternalLinks} />
        </div>

        <aside className="min-w-0 space-y-6">
          <section className="rounded-2xl border border-line bg-cream/30 p-5">
            <h2 className="font-semibold text-primary">Publishing</h2>
            <div className="mt-4 space-y-4">
              <Select
                label="Status"
                name="status"
                value={form.status}
                onChange={(event) => update("status", event.target.value as BlogStatus)}
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </Select>
              <Select
                label="Publishing frequency"
                name="frequency"
                value={form.frequency}
                onChange={(event) => update("frequency", event.target.value as Frequency)}
              >
                {FREQUENCIES.map((frequency) => (
                  <option key={frequency} value={frequency}>
                    {frequency}
                  </option>
                ))}
              </Select>
              <Input
                label="Scheduled for"
                name="scheduledFor"
                type="datetime-local"
                value={form.scheduledFor}
                onChange={(event) => update("scheduledFor", event.target.value)}
                hint={statusHint}
              />
              {initial?.publishedAt ? (
                <p className="text-sm text-muted">First published: {adminDate(initial.publishedAt)}</p>
              ) : null}
            </div>
            <div className="mt-5 grid gap-2">
              <Button type="button" onClick={() => void save(form.status)} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {saving ? "Saving" : mode === "edit" ? "Save changes" : "Create article"}
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => void save("DRAFT")} disabled={saving}>
                  Save draft
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => void save("SCHEDULED")} disabled={saving}>
                  Schedule
                </Button>
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={() => void save("PUBLISHED")} disabled={saving}>
                Publish now
              </Button>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-cream/30 p-5">
            <h2 className="font-semibold text-primary">SEO</h2>
            <div className="mt-4 space-y-4">
              <Input
                label="SEO title"
                name="seoTitle"
                maxLength={70}
                value={form.seoTitle}
                onChange={(event) => update("seoTitle", event.target.value)}
                hint={`${form.seoTitle.trim().length}/70 characters. The brand name is added automatically.`}
              />
              <Textarea
                label="Meta description"
                name="metaDescription"
                maxLength={180}
                value={form.metaDescription}
                onChange={(event) => update("metaDescription", event.target.value)}
                className="min-h-24"
              />
              <p className="-mt-2 text-sm text-muted">
                {form.metaDescription.trim().length}/180 characters. Aim for 120–160.
              </p>
              <Input
                label="Canonical URL (optional)"
                name="canonicalUrl"
                value={form.canonicalUrl}
                onChange={(event) => update("canonicalUrl", event.target.value)}
                placeholder="/blog/article-slug"
              />
              <Input
                label="Social title (optional)"
                name="ogTitle"
                value={form.ogTitle}
                onChange={(event) => update("ogTitle", event.target.value)}
              />
              <Textarea
                label="Social description (optional)"
                name="ogDescription"
                maxLength={300}
                value={form.ogDescription}
                onChange={(event) => update("ogDescription", event.target.value)}
                className="min-h-20"
              />
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-cream/30 p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-semibold text-primary">Keyword analysis</h2>
              <span className="text-sm font-semibold text-gold">
                {analysis.passed}/{analysis.checks.length}
              </span>
            </div>
            <p className="mt-2 text-sm text-muted">
              Keyword density: {analysis.density.toFixed(1)}%
              {analysis.density > 3.5
                ? " — high, consider trimming repeated phrases."
                : analysis.occurrences === 0
                  ? " — the focus keyword is not in the content yet."
                  : ""}
            </p>
            <ul className="mt-4 space-y-2">
              {analysis.checks.map((check) => (
                <li key={check.label} className="flex items-start gap-2 text-sm">
                  {check.pass ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
                  )}
                  <span className={check.pass ? "text-foreground/80" : "text-muted"}>{check.label}</span>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      {error ? (
        <p
          role="alert"
          className="break-words rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger [overflow-wrap:anywhere]"
        >
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" size="lg" disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {saving ? "Saving" : mode === "edit" ? "Save changes" : "Create article"}
        </Button>
        <Button type="button" variant="outline" size="lg" onClick={() => router.push("/admin/blog")}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
