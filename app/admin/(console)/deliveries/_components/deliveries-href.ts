import type { DeliveryTab } from "@/lib/admin/delivery-types"

/** The Deliveries page URL for a tab and page; the defaults stay out of the URL. */
export function deliveriesHref(tab: DeliveryTab, page = 1): string {
  const params = new URLSearchParams()
  if (tab !== "unconfirmed") params.set("tab", tab)
  if (page > 1) params.set("page", String(page))
  const query = params.toString()
  return query ? `/admin/deliveries?${query}` : "/admin/deliveries"
}

/** The page number from the URL; anything that isn't one is page 1. */
export function parsePage(value: string | string[] | undefined): number {
  const n = Number(Array.isArray(value) ? value[0] : value)
  return Number.isInteger(n) && n >= 1 ? Math.min(n, 100_000) : 1
}
