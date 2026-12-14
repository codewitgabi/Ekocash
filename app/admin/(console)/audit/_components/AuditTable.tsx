import Link from "next/link"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { AuditEntry } from "@/lib/admin/audit"
import { formatDateTime } from "@/lib/dates"

/** One row per entry; the full record (with any structured detail) opens underneath. */
export function AuditTable({ entries }: { entries: AuditEntry[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Time</TableHead>
            <TableHead>Who</TableHead>
            <TableHead>What</TableHead>
            <TableHead>Order</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((entry) => (
            <TableRow key={entry.id} className="[&>td]:align-top">
              <TableCell className="whitespace-nowrap text-muted-foreground">
                <time dateTime={new Date(entry.at).toISOString()}>{formatDateTime(entry.at)}</time>
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {entry.actor?.name ?? <span className="text-muted-foreground">System</span>}
              </TableCell>
              <TableCell className="min-w-72 whitespace-normal">
                <details className="group">
                  <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                    <span>{entry.summary}</span>
                    <span className="ml-2 text-xs data text-muted-foreground">{entry.action}</span>
                    <span className="ml-2 text-xs text-link underline-offset-4 group-open:hidden hover:underline">Details</span>
                    <span className="ml-2 hidden text-xs text-link underline-offset-4 group-open:inline hover:underline">Hide</span>
                  </summary>
                  <pre className="mt-2 max-h-80 overflow-auto rounded-md bg-muted p-3 text-xs data whitespace-pre-wrap">
                    {JSON.stringify(
                      {
                        id: entry.id,
                        at: new Date(entry.at).toISOString(),
                        actor: entry.actor,
                        action: entry.action,
                        orderRef: entry.orderRef,
                        detail: entry.detail,
                      },
                      null,
                      2
                    )}
                  </pre>
                </details>
              </TableCell>
              <TableCell>
                {entry.orderRef ? (
                  <Link href={`/admin/orders/${entry.orderRef}`} className="data text-link underline-offset-4 hover:underline">
                    {entry.orderRef}
                  </Link>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
