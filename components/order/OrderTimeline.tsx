import { CheckIcon } from "lucide-react"

import { formatTime } from "@/lib/dates"
import type { OrderStatus } from "@/lib/order-status"
import type { OrderEvent } from "@/lib/order-types"
import { cn } from "@/lib/utils"

const STEPS: { label: string; statuses: OrderStatus[] }[] = [
  { label: "Created", statuses: ["CREATED"] },
  { label: "Paid", statuses: ["PAID", "QUEUED"] },
  // Customers see a send that's unconfirmed or on hold as still delivering.
  { label: "Delivering", statuses: ["DELIVERING", "DELIVERY_UNCONFIRMED", "DELIVERY_ON_HOLD"] },
  { label: "Delivered", statuses: ["DELIVERED"] },
]

/** Created → Paid → Delivering → Delivered, with the time each happened. */
export function OrderTimeline({ events, className }: { events: OrderEvent[]; className?: string }) {
  const reachedAt = STEPS.map(({ statuses }) => events.find((e) => statuses.includes(e.status))?.at ?? null)
  const current = reachedAt.findLastIndex((at) => at !== null)

  return (
    <ol aria-label="Order timeline" className={cn("flex flex-col", className)}>
      {STEPS.map(({ label }, i) => {
        const at = reachedAt[i]
        const done = at !== null
        const isCurrent = i === current
        return (
          <li key={label} className="relative flex gap-4 pb-6 last:pb-0">
            {i < STEPS.length - 1 && (
              <span aria-hidden="true" className={cn("absolute top-7 bottom-0 left-[13px] w-0.5", done ? "bg-brand" : "bg-border")} />
            )}
            <span
              aria-hidden="true"
              className={cn(
                "relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full",
                done ? "bg-brand text-brand-foreground" : "border-2 bg-background",
                isCurrent && "bg-primary text-primary-foreground ring-4 ring-primary/20"
              )}
            >
              {done && <CheckIcon className="size-3.5" />}
            </span>
            <div className="flex flex-1 items-baseline justify-between gap-3 pt-0.5">
              <span className={cn("font-medium", !done && "text-muted-foreground")}>
                {label}
                {isCurrent && <span className="sr-only"> (current step)</span>}
                {!done && <span className="sr-only"> (not yet)</span>}
              </span>
              {at !== null && <span className="text-sm data text-muted-foreground">{formatTime(at)}</span>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
