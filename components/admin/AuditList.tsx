import type { AuditEntry } from "@/lib/admin/audit"
import { formatDateTime, formatTime } from "@/lib/dates"

/** Audit entries as a compact list: when, who, what. Newest first. */
export function AuditList({ entries, since }: { entries: AuditEntry[]; since: number }) {
  return (
    <ul className="divide-y">
      {entries.map((entry) => (
        <li key={entry.id} className="flex items-baseline gap-3 py-2.5 text-sm">
          <time dateTime={new Date(entry.at).toISOString()} className="data w-28 shrink-0 text-xs text-muted-foreground">
            {entry.at >= since ? formatTime(entry.at) : formatDateTime(entry.at)}
          </time>
          <span className="min-w-0">
            <span className="font-medium">{entry.actor?.name ?? "System"}</span>{" "}
            <span className="text-muted-foreground">{entry.summary}</span>
            {entry.orderRef && <span className="data ml-1 text-xs">{entry.orderRef}</span>}
          </span>
        </li>
      ))}
    </ul>
  )
}
