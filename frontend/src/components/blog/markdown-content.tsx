import Link from "next/link";
import type { ReactNode } from "react";
import { extractHeadings } from "@/lib/blog";

function safeHref(value: string): string | null {
  const href = value.trim();
  if (!href) return null;
  if (href.startsWith("#")) return href;
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  try {
    const url = new URL(href);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function isExternal(href: string): boolean {
  return /^https?:\/\//i.test(href);
}

function renderLink(href: string, label: string, key: string): ReactNode {
  const target = safeHref(href);
  if (!target) return <span key={key}>{label}</span>;
  if (isExternal(target)) {
    return (
      <a
        key={key}
        href={target}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-gold-600 underline decoration-gold/40 underline-offset-2 hover:text-gold"
      >
        {label}
      </a>
    );
  }
  return (
    <Link
      key={key}
      href={target}
      className="font-medium text-gold-600 underline decoration-gold/40 underline-offset-2 hover:text-gold"
    >
      {label}
    </Link>
  );
}

const INLINE_PATTERN = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;

export function renderInline(value: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let key = 0;

  for (const match of value.matchAll(INLINE_PATTERN)) {
    const index = match.index ?? 0;
    if (index > lastIndex) nodes.push(value.slice(lastIndex, index));
    const token = match[0];

    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={`b-${key++}`} className="font-semibold text-foreground">
          {renderInline(token.slice(2, -2))}
        </strong>,
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(<em key={`i-${key++}`}>{renderInline(token.slice(1, -1))}</em>);
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={`c-${key++}`}
          className="rounded bg-espresso/10 px-1.5 py-0.5 font-mono text-[0.9em] text-foreground"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else {
      const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (link) {
        nodes.push(renderLink(link[2], link[1], `a-${key++}`));
      } else {
        nodes.push(token);
      }
    }

    lastIndex = index + token.length;
  }

  if (lastIndex < value.length) nodes.push(value.slice(lastIndex));
  return nodes;
}

function headingIdMap(content: string): Map<string, string> {
  const map = new Map<string, string>();
  let index = 0;
  for (const heading of extractHeadings(content)) {
    map.set(`${index}:${heading.text}`, heading.id);
    index += 1;
  }
  return map;
}

const HEADING_CLASS: Record<2 | 3, string> = {
  2: "mt-10 scroll-mt-28 font-display text-heading font-bold text-foreground",
  3: "mt-8 scroll-mt-28 font-display text-subheading font-semibold text-foreground",
};

export function MarkdownContent({ content }: { content: string }) {
  const ids = headingIdMap(content);
  const blocks: ReactNode[] = [];
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  let index = 0;
  let key = 0;
  let headingIndex = 0;

  while (index < lines.length) {
    const raw = lines[index];
    const line = raw.trim();

    if (!line) {
      index += 1;
      continue;
    }

    if (line.startsWith("```")) {
      const code: string[] = [];
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith("```")) {
        code.push(lines[index]);
        index += 1;
      }
      index += 1;
      blocks.push(
        <pre
          key={`pre-${key++}`}
          className="mt-6 overflow-x-auto rounded-2xl border border-gold/20 bg-espresso p-5 text-sm leading-relaxed text-line"
        >
          <code>{code.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    const heading = /^(#{1,3})\s+(.+?)\s*#*$/.exec(line);
    if (heading) {
      const level = heading[1].length >= 3 ? 3 : 2;
      const text = heading[2];
      const id = ids.get(`${headingIndex}:${text}`) ?? `section-${headingIndex + 1}`;
      headingIndex += 1;
      const Tag = level === 2 ? "h2" : "h3";
      blocks.push(
        <Tag key={`h-${key++}`} id={id} className={HEADING_CLASS[level]}>
          {renderInline(text)}
        </Tag>,
      );
      index += 1;
      continue;
    }

    if (/^---+$/.test(line)) {
      blocks.push(<hr key={`hr-${key++}`} className="mt-8 border-gold/20" />);
      index += 1;
      continue;
    }

    if (line.startsWith(">")) {
      const quote: string[] = [];
      while (index < lines.length && lines[index].trim().startsWith(">")) {
        quote.push(lines[index].trim().replace(/^>\s?/, ""));
        index += 1;
      }
      blocks.push(
        <blockquote
          key={`quote-${key++}`}
          className="mt-6 border-l-4 border-gold/50 bg-gold/[0.06] px-5 py-3 text-pretty text-body italic leading-relaxed text-foreground/80"
        >
          {renderInline(quote.join(" "))}
        </blockquote>,
      );
      continue;
    }

    const unordered = /^[-*+]\s+/.test(line);
    const ordered = /^\d+[.)]\s+/.test(line);
    if (unordered || ordered) {
      const items: string[] = [];
      const pattern = unordered ? /^[-*+]\s+/ : /^\d+[.)]\s+/;
      while (index < lines.length) {
        const current = lines[index].trim();
        if (!pattern.test(current)) break;
        items.push(current.replace(pattern, ""));
        index += 1;
      }
      const ListTag = ordered ? "ol" : "ul";
      blocks.push(
        <ListTag
          key={`list-${key++}`}
          className={
            ordered
              ? "mt-5 list-decimal space-y-2 pl-6 text-body leading-relaxed text-foreground/85"
              : "mt-5 list-disc space-y-2 pl-6 text-body leading-relaxed text-foreground/85"
          }
        >
          {items.map((item, itemIndex) => (
            <li key={`li-${key++}-${itemIndex}`}>{renderInline(item)}</li>
          ))}
        </ListTag>,
      );
      continue;
    }

    const paragraph: string[] = [];
    while (index < lines.length) {
      const current = lines[index].trim();
      if (
        !current ||
        /^#{1,3}\s+/.test(current) ||
        current.startsWith("```") ||
        current.startsWith(">") ||
        /^[-*+]\s+/.test(current) ||
        /^\d+[.)]\s+/.test(current) ||
        /^---+$/.test(current)
      ) {
        break;
      }
      paragraph.push(current);
      index += 1;
    }
    if (paragraph.length) {
      blocks.push(
        <p
          key={`p-${key++}`}
          className="mt-5 text-pretty text-body leading-relaxed text-foreground/85"
        >
          {renderInline(paragraph.join(" "))}
        </p>,
      );
    } else {
      index += 1;
    }
  }

  return <div className="blog-content">{blocks}</div>;
}
