import Link from "next/link"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import type { DeliveryTab } from "@/lib/admin/delivery-types"

import { deliveriesHref } from "./deliveries-href"

/** Previous / "Page 2 of 4" / Next within the open tab. Hidden on a single page. */
export function DeliveriesPager({ tab, page, pageCount }: { tab: DeliveryTab; page: number; pageCount: number }) {
  if (pageCount <= 1) return null
  const step = buttonVariants({ variant: "outline", size: "sm" })
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-4">
      {page > 1 ? (
        <Link href={deliveriesHref(tab, page - 1)} className={step}>
          <ChevronLeftIcon data-icon="inline-start" /> Previous
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm text-muted-foreground">
        Page {page} of {pageCount}
      </span>
      {page < pageCount ? (
        <Link href={deliveriesHref(tab, page + 1)} className={step}>
          Next <ChevronRightIcon data-icon="inline-end" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  )
}
