import "server-only"

import { findOrder } from "@/lib/orders"

/**
 * "Email me a link to this order". The backend will email a signed link
 * to /orders/[ref] when the ref and email match (POST /orders/track-link);
 * until that endpoint exists, matches are only logged during development.
 * Callers show the same message either way, so refs can't be probed.
 */
export async function requestOrderLink(ref: string, email: string): Promise<void> {
  const order = findOrder(ref)
  if (!order || order.email !== email) return
  if (process.env.NODE_ENV !== "production") console.info(`[track] order link for ${order.ref} requested by ${email}`)
}
