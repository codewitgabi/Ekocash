import "server-only"

import { refPath, staffAction } from "@/lib/admin/api"
import { toAdminOrder, type AdminOrder, type AdminOrderDto } from "@/lib/admin/ops-types"

/**
 * Staff actions on an order. The backend decides what's allowed from each
 * status; the order page shows the buttons from `order.actions`.
 */

export const NOTE_MAX = 500
export const REASON_MAX = 300

export type ActionResult =
  { ok: true; order: AdminOrder | null } | { ok: false; reason: "not_allowed" | "not_found" | "no_delivery" | "invalid" | "unavailable" }

async function act(path: string, body?: unknown): Promise<ActionResult> {
  const res = await staffAction<AdminOrderDto | { id: string }>(path, { method: "POST", body: body ?? {} })
  if (res.ok) return { ok: true, order: "ref" in (res.data as object) ? toAdminOrder(res.data as AdminOrderDto) : null }
  if (res.error === "not_allowed" || res.error === "not_found" || res.error === "no_delivery") return { ok: false, reason: res.error }
  if (res.error === "not_on_hold") return { ok: false, reason: "not_allowed" }
  if (res.error === "validation_failed") return { ok: false, reason: "invalid" }
  return { ok: false, reason: "unavailable" }
}

const order = (ref: string, rest: string) => `/admin/orders/${refPath(ref)}${rest}`

/** Clears a reviewed order for automatic delivery. */
export const approveOrder = (ref: string) => act(order(ref, "/approve"))
/** Sends a held order again, with a fresh round of retries. */
export const retryHeldOrder = (ref: string) => act(`/admin/deliveries/${refPath(ref)}/retry`)
/** Full refund of what was paid, through Flutterwave. */
export const startRefund = (ref: string, reason: string) => act(order(ref, "/refund"), { reason })
export const markDisputed = (ref: string, reason: string) => act(order(ref, "/dispute"), { reason })
export const addNote = (ref: string, text: string) => act(order(ref, "/notes"), { text })
/** A refund made by hand in the Flutterwave dashboard. */
export const recordRefund = (ref: string, gatewayRef: string) => act(order(ref, "/refund/record"), { gatewayRef })
export const closeDispute = (ref: string, result: "delivered" | "refunded" | "chargeback_lost", note: string) =>
  act(order(ref, "/dispute/close"), { result, note })
