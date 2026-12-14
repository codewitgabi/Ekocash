import Link from "next/link"

import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { LedgerEntry, LedgerType } from "@/lib/admin/float-types"
import { formatDateTime } from "@/lib/dates"
import { formatUnits } from "@/lib/money"
import { cn } from "@/lib/utils"

const TYPE_LABELS: Record<LedgerType, string> = {
  topup: "Top-up",
  reserve: "Held",
  release: "Freed",
  delivery: "Delivered",
  adjustment: "Adjustment",
}

/** "+50,000" for money in, "−25,000" out; holds aren't in or out, so no sign. */
function change(entry: LedgerEntry): { text: string; tone: "in" | "out" | "hold" } {
  switch (entry.type) {
    case "topup":
      return { text: `+${formatUnits(entry.units)}`, tone: "in" }
    case "delivery":
      return { text: `−${formatUnits(entry.units)}`, tone: "out" }
    case "adjustment":
      return entry.units >= 0
        ? { text: `+${formatUnits(entry.units)}`, tone: "in" }
        : { text: `−${formatUnits(-entry.units)}`, tone: "out" }
    default:
      return { text: formatUnits(entry.units), tone: "hold" }
  }
}

export function LedgerTable({ entries }: { entries: LedgerEntry[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Time</TableHead>
            <TableHead>Account</TableHead>
            <TableHead>Type</TableHead>
            <TableHead className="text-right">Game Naira</TableHead>
            <TableHead>Order</TableHead>
            <TableHead>Note</TableHead>
            <TableHead>By</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((entry) => {
            const { text, tone } = change(entry)
            return (
              <TableRow key={entry.id}>
                <TableCell className="whitespace-nowrap text-muted-foreground">{formatDateTime(entry.at)}</TableCell>
                <TableCell>{entry.accountLabel}</TableCell>
                <TableCell>
                  <Badge variant={entry.type === "adjustment" ? "outline" : "secondary"}>{TYPE_LABELS[entry.type]}</Badge>
                </TableCell>
                <TableCell
                  className={cn(
                    "text-right data",
                    tone === "in" && "text-success",
                    tone === "out" && "text-foreground",
                    tone === "hold" && "text-muted-foreground"
                  )}
                >
                  {text}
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
                <TableCell className="max-w-72 min-w-48 [overflow-wrap:anywhere] whitespace-normal text-muted-foreground">
                  {entry.note ?? "—"}
                </TableCell>
                <TableCell className="whitespace-nowrap text-muted-foreground">{entry.staffName ?? "Automatic"}</TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
