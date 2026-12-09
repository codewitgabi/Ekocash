import "server-only"

import { randomInt } from "node:crypto"

/**
 * Orders (POST /orders, GET /orders/[ref]).
 * Kept in server memory until the orders API is connected, so they reset
 * when the server restarts. Prices are copied from the server's package
 * list at creation; nothing here trusts a price from the browser.
 */

export type OrderStatus = "AWAITING_PAYMENT"

export type Order = {
  ref: string
  email: string
  packageId: string
  units: number
  priceKobo: number
  username: string
  phone: string | null
  status: OrderStatus
  createdAt: number
  expiresAt: number
}

const PAY_WITHIN_MS = 30 * 60_000
const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789" // no 0/O, 1/I

const store = ((globalThis as { __ekOrders?: Map<string, Order> }).__ekOrders ??= new Map())

function newRef(): string {
  let ref: string
  do {
    ref = "EK-" + Array.from({ length: 6 }, () => REF_ALPHABET[randomInt(REF_ALPHABET.length)]).join("")
  } while (store.has(ref))
  return ref
}

export function createOrder(input: Omit<Order, "ref" | "status" | "createdAt" | "expiresAt">): Order {
  const now = Date.now()
  const order: Order = { ...input, ref: newRef(), status: "AWAITING_PAYMENT", createdAt: now, expiresAt: now + PAY_WITHIN_MS }
  store.set(order.ref, order)
  return order
}

/** Orders this customer has placed, newest first. */
export function ordersFor(email: string): Order[] {
  return [...store.values()].filter((o) => o.email === email).sort((a, b) => b.createdAt - a.createdAt)
}
