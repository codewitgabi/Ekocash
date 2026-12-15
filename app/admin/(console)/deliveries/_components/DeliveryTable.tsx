import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { deliveryErrorLabel, type DeliveryRow, type DeliveryTab } from "@/lib/admin/delivery-types"
import { formatDateTime } from "@/lib/dates"
import { formatUnits } from "@/lib/money"

import { RetryDeliveryButton } from "../../_components/RetryDeliveryButton"
import { OutcomeBadge } from "./OutcomeBadge"
import { ResolveDialog } from "./ResolveDialog"

/** Dense deliveries table for wider screens. The ref opens the drawer. */
export function DeliveryTable({ tab, rows, onOpen }: { tab: DeliveryTab; rows: DeliveryRow[]; onOpen: (ref: string) => void }) {
  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Ref</TableHead>
            <TableHead>Username</TableHead>
            <TableHead className="text-right">Units</TableHead>
            <TableHead className="text-right">Attempts</TableHead>
            <TableHead>Last error</TableHead>
            <TableHead>Outcome</TableHead>
            <TableHead>Time</TableHead>
            {tab === "delivered" && <TableHead>Tx ref</TableHead>}
            {(tab === "unconfirmed" || tab === "on_hold") && (
              <TableHead>
                <span className="sr-only">Decision</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.ref}>
              <TableCell>
                <button
                  type="button"
                  onClick={() => onOpen(row.ref)}
                  className="rounded-sm data font-medium text-link underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {row.ref}
                </button>
              </TableCell>
              <TableCell className="data">@{row.username}</TableCell>
              <TableCell className="text-right data">{formatUnits(row.units)}</TableCell>
              <TableCell className="text-right data">{row.attempts}</TableCell>
              <TableCell className="max-w-48 truncate text-muted-foreground">{deliveryErrorLabel(row.lastErrorCode) ?? "—"}</TableCell>
              <TableCell>
                <OutcomeBadge outcome={row.outcome} />
              </TableCell>
              <TableCell className="whitespace-nowrap text-muted-foreground">{formatDateTime(row.at)}</TableCell>
              {tab === "delivered" && <TableCell className="data">{row.txRef ?? "—"}</TableCell>}
              {tab === "unconfirmed" && (
                <TableCell className="text-right">{row.outcome === "unconfirmed" && <ResolveDialog delivery={row} />}</TableCell>
              )}
              {tab === "on_hold" && (
                <TableCell className="text-right">
                  {row.outcome === "on_hold" && (
                    <RetryDeliveryButton orderRef={row.ref} username={row.username} trigger="Retry" triggerVariant="outline" />
                  )}
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
