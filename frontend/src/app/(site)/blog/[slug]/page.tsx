import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CalendarDays, Clock, ExternalLink, List, UserRound } from "lucide-react";
import { JsonLd } from "@/components/JsonLd";
import { BlogCard } from "@/components/blog/blog-card";
import { MarkdownContent } from "@/components/blog/markdown-content";
import { ShareLinks } from "@/components/blog/share-links";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { SmartImage } from "@/components/ui/smart-image";
import {
  blogPath,
  extractHeadings,
  formatBlogDate,
  formatBlogDateIso,
  trustedExternalLinks,
  trustedInternalLinks,
} from "@/lib/blog";
import { getBlogBySlug, getRelatedBlogs } from "@/lib/data/blog-repository";
import { blogPostingJsonLd } from "@/lib/schema";
import { blogMetadata, pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const blog = await getBlogBySlug(slug);

  if (!blog) {
    return pageMetadata({
      title: "Article not found",
      description: "The requested article is not available.",
      path: "/blog",
      canonical: null,
      robots: { index: false, follow: false },
    });
  }

  return blogMetadata(blog);
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const blog = await getBlogBySlug(slug);
  if (!blog) notFound();

  const related = await getRelatedBlogs(blog, 3);
  const headings = extractHeadings(blog.content);
  const articleUrl = `${SITE.url}${blogPath(blog.slug)}`;
  const currentPath = blogPath(blog.slug);

  const internalLinks = trustedInternalLinks(blog, currentPath);
  const externalLinks = trustedExternalLinks(blog);

  return (
    <div className="bg-cream pb-16 pt-24 sm:pt-28">
      <JsonLd data={blogPostingJsonLd(blog)} />

      <div className="container-x">
        <Breadcrumbs
          items={[
            { label: "Blog", href: "/blog" },
            { label: blog.title },
          ]}
          path={currentPath}
        />
      </div>

      <article className="container-x">
        <header className="mx-auto mt-6 max-w-3xl sm:mt-10">
          <Badge tone="gold">{blog.category}</Badge>
          <h1 className="mt-4 text-balance font-display text-display-2 font-bold leading-tight text-foreground">
            {blog.title}
          </h1>
          <p className="mt-4 text-pretty text-lg leading-relaxed text-muted">{blog.summary}</p>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5">
              <UserRound className="h-4 w-4 text-gold" aria-hidden="true" />
              {blog.author}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4 text-gold" aria-hidden="true" />
              <time dateTime={formatBlogDateIso(blog.publishedAt)}>
                {formatBlogDate(blog.publishedAt)}
              </time>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-gold" aria-hidden="true" />
              {blog.readingMinutes} min read
            </span>
          </div>

          <div className="mt-6">
            <ShareLinks title={blog.title} url={articleUrl} />
          </div>
        </header>

        {blog.coverImage?.url && (
          <div className="relative mx-auto mt-8 aspect-[16/9] w-full max-w-5xl overflow-hidden rounded-3xl border border-gold/25 bg-espresso sm:mt-10">
            <SmartImage
              src={blog.coverImage.url}
              alt={blog.coverImage.alt || blog.title}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 960px"
              className="object-cover"
            />
          </div>
        )}

        <div className="mx-auto mt-10 grid max-w-5xl gap-10 lg:grid-cols-[minmax(0,1fr)_260px] lg:items-start">
          <div className="min-w-0">
            <MarkdownContent content={blog.content} />

            {blog.tags.length > 0 && (
              <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-gold/20 pt-6">
                <span className="text-sm font-semibold text-muted">Tags:</span>
                {blog.tags.map((tag) => (
                  <Badge key={tag} tone="neutral">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}

            {internalLinks.length > 0 && (
              <section className="mt-10 rounded-3xl border border-gold/25 bg-surface p-6" aria-labelledby="related-reading">
                <h2 id="related-reading" className="font-display text-subheading font-semibold text-foreground">
                  Further reading
                </h2>
                <ul className="mt-4 space-y-3">
                  {internalLinks.map((link) => (
                    <li key={`${link.targetUrl}-${link.anchorText}`}>
                      <Link
                        href={link.targetUrl}
                        className="inline-flex items-start gap-2 text-body font-medium text-gold hover:text-gold"
                      >
                        <ArrowRight className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          {link.anchorText}
                          {link.reason && (
                            <span className="mt-0.5 block text-sm font-normal text-muted">
                              {link.reason}
                            </span>
                          )}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {externalLinks.length > 0 && (
              <section className="mt-8" aria-labelledby="external-references">
                <h2 id="external-references" className="font-display text-subheading font-semibold text-foreground">
                  References
                </h2>
                <ul className="mt-3 space-y-2">
                  {externalLinks.map((link) => (
                    <li key={link.url}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel={link.trusted ? "noopener noreferrer" : "noopener noreferrer nofollow"}
                        className="inline-flex items-start gap-2 text-body text-gold hover:text-gold"
                      >
                        <ExternalLink className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          {link.anchorText}
                          {link.siteName && (
                            <span className="ml-1 text-muted">({link.siteName})</span>
                          )}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <aside className="lg:sticky lg:top-28">
            {headings.length > 1 && (
              <nav
                aria-label="On this page"
                className="rounded-3xl border border-gold/25 bg-surface p-5"
              >
                <p className="inline-flex items-center gap-2 text-eyebrow font-semibold uppercase tracking-[0.16em] text-muted">
                  <List className="h-4 w-4 text-gold" aria-hidden="true" /> On this page
                </p>
                <ol className="mt-3 space-y-2 text-sm">
                  {headings.map((heading) => (
                    <li key={heading.id} className={heading.level === 3 ? "pl-4" : undefined}>
                      <a href={`#${heading.id}`} className="text-muted hover:text-gold-600">
                        {heading.text}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}

            <div className="mt-4 rounded-3xl border border-gold/25 bg-primary-deep p-5 text-white">
              <p className="text-eyebrow font-semibold uppercase tracking-[0.16em] text-gold">
                Looking for a plot?
              </p>
              <p className="mt-2 text-body leading-relaxed text-line">
                Explore our official plotted developments in Villupuram and Salem, with original
                layout drawings available to inspect.
              </p>
              <Link
                href="/buy"
                className={buttonVariants({ variant: "light", className: "mt-4 w-full" })}
              >
                View All Properties
              </Link>
            </div>
          </aside>
        </div>

        <p className="mx-auto mt-10 max-w-5xl rounded-2xl border border-gold/20 bg-gold/[0.05] px-5 py-4 text-sm leading-relaxed text-muted">
          This article is general guidance, not legal advice. Always verify approvals, title
          documents and survey details with qualified professionals before buying property.
        </p>

        {related.length > 0 && (
          <section className="mx-auto mt-12 max-w-5xl" aria-labelledby="more-articles">
            <h2 id="more-articles" className="font-display text-heading font-bold text-foreground">
              More articles
            </h2>
            <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <BlogCard key={item.id} blog={item} />
              ))}
            </div>
          </section>
        )}
      </article>
    </div>
  );
}
