import { cn } from "@/lib/utils";

export function AdminFilterBar({
  onSubmit,
  children,
  className,
}: {
  onSubmit: React.FormEventHandler<HTMLFormElement>;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <form
      onSubmit={onSubmit}
      className={cn(
        "grid min-w-0 grid-cols-1 gap-3 rounded-2xl border border-line bg-surface p-4 sm:p-5",
        className,
      )}
    >
      {children}
    </form>
  );
}
