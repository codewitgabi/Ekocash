import { ChevronRightIcon } from "lucide-react"

import { deliveryErrorLabel, type DeliveryRow } from "@/lib/admin/delivery-types"
import { formatDateTime } from "@/lib/dates"
import { formatUnits } from "@/lib/money"

import { OutcomeBadge } from "./OutcomeBadge"

/** Deliveries as tappable cards for phones. Each opens the drawer, where Resolve and Retry live. */
export function DeliveryCards({ rows, onOpen }: { rows: DeliveryRow[]; onOpen: (ref: string) => void }) {
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((row) => {
        const error = deliveryErrorLabel(row.lastErrorCode)
        return (
          <li key={row.ref}>
            <button
              type="button"
              onClick={() => onOpen(row.ref)}
              className="flex w-full items-center gap-3 rounded-lg border bg-card p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate data font-medium">@{row.username}</span>
                  <OutcomeBadge outcome={row.outcome} />
                </div>
                <div className="text-xs text-muted-foreground">
                  <span className="data">{formatUnits(row.units)}</span> · <span className="data">{row.ref}</span> ·{" "}
                  {row.attempts === 1 ? "1 attempt" : `${row.attempts} attempts`}
                </div>
                {error && <div className="text-xs text-destructive">{error}</div>}
                <div className="text-xs text-muted-foreground">
                  {formatDateTime(row.at)}
                  {row.txRef && (
                    <>
                      {" · Tx "}
                      <span className="data">{row.txRef}</span>
                    </>
                  )}
                </div>
              </div>
              <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
