import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, Search } from "lucide-react";
import { BlogCard } from "@/components/blog/blog-card";
import { PageHeader } from "@/components/layout/page-header";
import { buttonVariants } from "@/components/ui/button";
import { getBlogCategories, listBlogs } from "@/lib/data/blog-repository";
import { pageMetadata } from "@/lib/seo";
import type { RawSearchParams } from "@/lib/search-params";

const PAGE_SIZE = 9;

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function pageNumber(value: string | string[] | undefined): number {
  const parsed = Number(one(value));
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 1;
}

function buildHref(input: {
  q?: string;
  category?: string;
  page?: number;
}): string {
  const params = new URLSearchParams();
  if (input.q) params.set("q", input.q);
  if (input.category) params.set("category", input.category);
  if (input.page && input.page > 1) params.set("page", String(input.page));
  const query = params.toString();
  return query ? `/blog?${query}` : "/blog";
}

export function generateMetadata(): Metadata {
  return pageMetadata({
    title: "Real Estate Blog & Guides",
    description: "Read practical property guides from SMA REALESTATE AND BUILDERS on plots, approvals, site visits, and buying property in Villupuram, Salem and Tamil Nadu.",
    path: "/blog",
  });
}

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const sp = await searchParams;
  const q = one(sp.q)?.trim().slice(0, 120) || undefined;
  const category = one(sp.category)?.trim().slice(0, 80) || undefined;
  const page = pageNumber(sp.page);

  const [listing, categories] = await Promise.all([
    listBlogs({ q, category, page, limit: PAGE_SIZE }),
    getBlogCategories(),
  ]);

  const showFeatured = !q && !category && page === 1 && listing.items.length > 0;
  const featured = showFeatured ? listing.items[0] : undefined;
  const articles = featured ? listing.items.slice(1) : listing.items;
  const hasFilters = Boolean(q || category);

  return (
    <div className="bg-cream">
      <PageHeader
        eyebrow="Insights"
        title="Real estate blog"
        description="Clear, practical guidance for buying land and property in Tamil Nadu — from documents and approvals to site visits and negotiation."
        breadcrumb={[{ href: "/blog", label: "Blog" }]}
      />

      <div className="container-x py-10 sm:py-16">
        <div className="max-w-4xl">
          <h2 className="font-display text-heading font-bold text-foreground">Property guides by SMA REALESTATE AND BUILDERS</h2>
          <p className="mt-4 max-w-[80ch] text-body leading-relaxed text-muted">
            The SMA REALESTATE AND BUILDERS blog is built to help buyers, investors, and families make informed property decisions in Tamil Nadu. Buying land or property involves more than finding a good location. It requires careful document checks, understanding approvals, comparing prices, and knowing the right questions to ask before a site visit. Our guides break these topics into clear, practical advice you can use.
          </p>
          <p className="mt-3 max-w-[80ch] text-body leading-relaxed text-muted">
            Whether you are exploring residential plots in Villupuram, checking DTCP approval details, planning a site visit, or comparing property options across Salem, Kanchipuram, and nearby areas, these articles are designed to give you confidence. We share local insights, document-first checklists, and straightforward explanations so you can avoid common mistakes and move forward with clarity. Browse the latest guides below and contact our team if you need personal assistance.
          </p>
        </div>

        <div className="mt-10 flex flex-col gap-6 rounded-3xl border border-gold/25 bg-surface p-5 sm:p-7">
          <form
            action="/blog"
            method="get"
            role="search"
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <label htmlFor="blog-search" className="text-eyebrow font-semibold uppercase tracking-[0.16em] text-muted">
                Search articles
              </label>
              <div className="mt-2 flex items-center gap-2 rounded-full border border-line bg-cream px-4">
                <Search className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                <input
                  id="blog-search"
                  name="q"
                  type="search"
                  defaultValue={q}
                  placeholder="Search by topic or keyword"
                  className="h-11 w-full bg-transparent text-body text-foreground outline-none placeholder:text-muted"
                />
              </div>
            </div>
            <div className="sm:w-56">
              <label htmlFor="blog-category" className="text-eyebrow font-semibold uppercase tracking-[0.16em] text-muted">
                Category
              </label>
              <select
                id="blog-category"
                name="category"
                defaultValue={category ?? ""}
                className="mt-2 h-11 w-full rounded-full border border-line bg-cream px-4 text-body text-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
              >
                <option value="">All categories</option>
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className={buttonVariants({ className: "h-11" })}>
              Search
            </button>
          </form>

          {categories.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-muted">Browse:</span>
              <Link
                href={buildHref({ q })}
                aria-current={!category ? "page" : undefined}
                className={buttonVariants({
                  variant: !category ? "primary" : "outline",
                  size: "sm",
                })}
              >
                All
              </Link>
              {categories.map((item) => (
                <Link
                  key={item}
                  href={buildHref({ q, category: item })}
                  aria-current={category === item ? "page" : undefined}
                  className={buttonVariants({
                    variant: category === item ? "primary" : "outline",
                    size: "sm",
                  })}
                >
                  {item}
                </Link>
              ))}
            </div>
          )}
        </div>

        {listing.items.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-gold/25 bg-surface px-6 py-14 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-gold" aria-hidden="true" />
            <h2 className="mt-4 font-display text-subheading font-semibold text-foreground">
              {hasFilters ? "No articles match this search" : "Articles are on the way"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-body text-muted">
              {hasFilters
                ? "Try a different keyword or browse all categories."
                : "Our team is preparing practical property guides. Please check back soon."}
            </p>
            {hasFilters && (
              <Link href="/blog" className={buttonVariants({ className: "mt-6" })}>
                View all articles
              </Link>
            )}
          </div>
        ) : (
          <>
            {featured && (
              <div className="mt-10">
                <p className="eyebrow text-gold-600">Latest guide</p>
                <div className="mt-3">
                  <BlogCard blog={featured} featured />
                </div>
              </div>
            )}

            {articles.length > 0 && (
              <div className="mt-10">
                {featured && (
                  <h2 className="font-display text-heading font-bold text-foreground">
                    More articles
                  </h2>
                )}
                <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {articles.map((blog) => (
                    <BlogCard key={blog.id} blog={blog} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {listing.pages > 1 && (
          <nav
            aria-label="Blog pagination"
            className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-gold/20 pt-6"
          >
            {listing.page > 1 ? (
              <Link
                href={buildHref({ q, category, page: listing.page - 1 })}
                className={buttonVariants({ variant: "outline" })}
                rel="prev"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Newer articles
              </Link>
            ) : (
              <span />
            )}
            <span className="text-sm text-muted">
              Page {listing.page} of {listing.pages}
            </span>
            {listing.page < listing.pages ? (
              <Link
                href={buildHref({ q, category, page: listing.page + 1 })}
                className={buttonVariants({ variant: "outline" })}
                rel="next"
              >
                Older articles <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </div>
    </div>
  );
}
