import Link from "next/link"

import { Badge } from "@/components/ui/badge"
import { DELIVERY_TABS, type DeliveryTab } from "@/lib/admin/delivery-types"
import { cn } from "@/lib/utils"

import { deliveriesHref } from "./deliveries-href"

/** Tabs as links: each tab is its own page of results from the server. */
export function DeliveryTabs({ current, counts }: { current: DeliveryTab; counts: Record<DeliveryTab, number> }) {
  return (
    <nav aria-label="Delivery lists" className="max-w-full overflow-x-auto">
      <div className="inline-flex w-fit items-center gap-0.5 rounded-lg bg-muted p-[3px] text-muted-foreground">
        {DELIVERY_TABS.map(({ value, label }) => {
          const active = value === current
          return (
            <Link
              key={value}
              href={deliveriesHref(value)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-sm font-medium whitespace-nowrap text-foreground/60 transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
                active && "bg-background text-foreground shadow-sm dark:bg-input/30"
              )}
            >
              {label}
              <Badge variant={value === "unconfirmed" && counts[value] > 0 ? "default" : "secondary"} className="data">
                {counts[value]}
              </Badge>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
