import { cacheLife, cacheTag } from "next/cache"

import { backend } from "@/lib/backend"

/**
 * Whether automatic delivery is running and whether any package is sold out,
 * from the backend's public `GET /status`. The header chip and the shop's
 * banners read it.
 */
export type ShopStatus = {
  /** "paused" while an admin, or the system after repeated failures, has stopped sending. */
  delivery: "running" | "paused"
  someSoldOut: boolean
}

/** Cache tag for the status; updateTag() it after an admin pauses or resumes delivery. */
export const SHOP_STATUS_TAG = "shop-status"

/**
 * Cached for 15 seconds. If the backend can't be reached, delivery reads as
 * running: an outage of the status endpoint says nothing about delivery, and
 * customers shouldn't be told it stopped when it may not have.
 */
export async function getShopStatus(): Promise<ShopStatus> {
  "use cache"
  cacheTag(SHOP_STATUS_TAG)
  cacheLife({ stale: 15, revalidate: 15, expire: 120 })
  const res = await backend<ShopStatus>("/status", { anonymous: true })
  if (!res.ok) {
    console.error(`[status] couldn't load the delivery status (${res.error})`)
    return { delivery: "running", someSoldOut: false }
  }
  return { delivery: res.data.delivery === "paused" ? "paused" : "running", someSoldOut: Boolean(res.data.someSoldOut) }
}
