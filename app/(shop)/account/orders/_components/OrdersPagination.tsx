import Link from "next/link"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { ordersHref, type OrderFilter } from "./filters"

/** Previous / "Page 2 of 4" / Next. Hidden when everything fits on one page. */
export function OrdersPagination({ filter, page, pageCount }: { filter: OrderFilter; page: number; pageCount: number }) {
  if (pageCount <= 1) return null
  const step = cn(buttonVariants({ variant: "outline" }), "h-11 rounded-full px-4")

  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-4">
      {page > 1 ? (
        <Link href={ordersHref(filter, page - 1)} className={step}>
          <ChevronLeftIcon aria-hidden="true" /> Previous
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm text-muted-foreground">
        Page {page} of {pageCount}
      </span>
      {page < pageCount ? (
        <Link href={ordersHref(filter, page + 1)} className={step}>
          Next <ChevronRightIcon aria-hidden="true" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  )
}
