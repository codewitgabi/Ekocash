import "server-only"

import { redirect } from "next/navigation"

import { getSession } from "@/lib/auth/session"
import { expireIfDue, findOrder, type Order } from "@/lib/orders"
import { requestTime } from "@/lib/server-time"

/**
 * This customer's order, or null if there's no such order or it belongs to
 * someone else (both look the same, so refs can't be probed).
 */
export async function findOwnOrder(ref: string, email: string): Promise<Order | null> {
  const order = findOrder(ref)
  if (!order || order.email !== email) return null
  return expireIfDue(order, await requestTime())
}

/** The signed-in customer's order. Sends signed-out visitors to log in and back. */
export async function getMyOrder(ref: string, returnTo: string): Promise<Order | null> {
  const session = await getSession()
  if (!session) redirect(`/login?next=${encodeURIComponent(returnTo)}`)
  return findOwnOrder(ref, session.email)
}
