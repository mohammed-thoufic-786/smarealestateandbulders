import Link from "next/link";
import { ArrowUpRight, Clock } from "lucide-react";
import { SmartImage } from "@/components/ui/smart-image";
import { Badge } from "@/components/ui/badge";
import { blogPath, formatBlogDate, formatBlogDateIso } from "@/lib/blog";
import type { BlogPost } from "@/lib/types";
import { cn } from "@/lib/utils";

export function BlogCard({
  blog,
  featured = false,
}: {
  blog: BlogPost;
  featured?: boolean;
}) {
  return (
    <article
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-3xl border border-gold/25 bg-surface transition-all duration-300 ease-smooth",
        "hover:-translate-y-1 hover:border-gold/60 hover:shadow-glow",
        featured && "lg:grid lg:grid-cols-2 lg:items-stretch",
      )}
    >
      <Link
        href={blogPath(blog.slug)}
        className={cn(
          "flex h-full flex-col focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold",
          featured && "lg:contents",
        )}
      >
        <div
          className={cn(
            "relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br from-primary-deep via-primary to-gold/40",
            featured && "lg:aspect-auto lg:min-h-[320px]",
          )}
        >
          {blog.coverImage?.url ? (
            <SmartImage
              src={blog.coverImage.url}
              alt={blog.coverImage.alt || blog.title}
              fill
              sizes={featured ? "(max-width: 1024px) 100vw, 50vw" : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"}
              className="object-cover transition-transform duration-[900ms] ease-smooth group-hover:scale-[1.04]"
            />
          ) : (
            <div className="flex h-full items-end p-6">
              <span className="font-display text-subheading font-semibold text-white/90">
                {blog.category}
              </span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
          <div className="absolute left-4 top-4">
            <Badge tone="dark" className="backdrop-blur-md border-gold/40 bg-espresso/80 text-gold">
              {blog.category}
            </Badge>
          </div>
        </div>

        <div className={cn("flex flex-1 flex-col p-5 sm:p-6", featured && "lg:justify-center lg:p-10")}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <time dateTime={formatBlogDateIso(blog.publishedAt)}>
              {formatBlogDate(blog.publishedAt)}
            </time>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              {blog.readingMinutes} min read
            </span>
          </div>

          <h3
            className={cn(
              "mt-3 text-balance font-display font-semibold leading-snug text-foreground",
              featured ? "text-heading sm:text-display-2" : "text-subheading",
            )}
          >
            {blog.title}
          </h3>
          <p
            className={cn(
              "mt-3 text-pretty text-body leading-relaxed text-muted",
              featured ? "sm:text-lg" : "line-clamp-3",
            )}
          >
            {blog.summary}
          </p>

          <span className="mt-5 inline-flex items-center gap-2 text-nav font-semibold text-gold-600 group-hover:text-gold">
            Read article
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </span>
        </div>
      </Link>
    </article>
  );
}
