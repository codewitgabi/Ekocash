import Link from "next/link"

import { cn } from "@/lib/utils"

import { ORDER_FILTERS, ordersHref, type OrderFilter } from "./filters"

/** All / Active / Delivered / Refunded, as links so the URL keeps the choice. */
export function OrderFilters({ current }: { current: OrderFilter }) {
  return (
    <nav aria-label="Filter orders" className="mb-6 flex flex-wrap gap-2">
      {ORDER_FILTERS.map(({ id, label }) => (
        <Link
          key={id}
          href={ordersHref(id)}
          aria-current={id === current ? "page" : undefined}
          className={cn(
            "flex h-11 items-center rounded-full border px-5 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
            id === current ? "border-primary bg-primary/10" : "hover:bg-muted"
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}
