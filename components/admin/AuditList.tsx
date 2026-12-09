import Link from "next/link"

import type { AuditEntry } from "@/lib/admin/audit"
import { formatDateTime, formatTime } from "@/lib/dates"

/**
 * Audit entries as a compact list: when, who, what. Newest first.
 * `linkOrders` adds a link to each entry's order (leave off on an order's own page).
 */
export function AuditList({ entries, since, linkOrders = true }: { entries: AuditEntry[]; since: number; linkOrders?: boolean }) {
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
            {entry.orderRef && linkOrders && (
              <Link href={`/admin/orders/${entry.orderRef}`} className="data ml-1 text-xs text-link underline-offset-4 hover:underline">
                {entry.orderRef}
              </Link>
            )}
          </span>
        </li>
      ))}
    </ul>
  )
}
