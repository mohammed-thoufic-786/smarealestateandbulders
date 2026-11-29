import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  backHref,
  backLabel,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="min-w-0 space-y-4">
      {backHref ? (
        <Link
          href={backHref}
          className="inline-flex min-h-10 items-center gap-2 break-words text-sm font-semibold text-muted transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" /> {backLabel ?? "Back"}
        </Link>
      ) : null}
      <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="eyebrow break-words">{eyebrow}</p>
          <h1 className="mt-2 break-words font-display text-3xl text-primary sm:text-4xl">
            {title}
          </h1>
          {description ? (
            <p className="mt-2 break-words text-body text-muted">{description}</p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex min-w-0 flex-wrap items-center gap-2 sm:justify-end">
            {actions}
          </div>
        ) : null}
      </div>
    </header>
  );
}
