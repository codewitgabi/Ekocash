import { InfoIcon } from "lucide-react";

/** Closed / low-stock message set by an admin in settings. */
export function NoticeBanner({ message }: { message: string | null }) {
  if (!message) return null;

  return (
    <div
      role="status"
      className="flex min-h-9 items-center justify-center gap-2 bg-secondary px-4 py-2 text-center text-sm font-medium text-secondary-foreground"
    >
      <InfoIcon aria-hidden="true" className="size-4 shrink-0" />
      {message}
    </div>
  );
}
