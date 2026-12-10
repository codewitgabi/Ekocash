import "server-only"

import { refPath, staffAction } from "@/lib/admin/api"
import { toAdminOrder, type AdminOrder, type AdminOrderDto } from "@/lib/admin/ops-types"

/**
 * Order actions (OPERATIONS_API_HANDOFF.md, "Order actions"). The backend
 * decides what's allowed from each status; the order page shows the buttons
 * from `order.actions`.
 */

export const NOTE_MAX = 500
export const REASON_MAX = 300

export type ActionResult = { ok: true; order: AdminOrder | null } | { ok: false; reason: "not_allowed" | "not_found" | "no_delivery" | "invalid" | "unavailable" }

async function act(path: string, body?: unknown): Promise<ActionResult> {
  const res = await staffAction<AdminOrderDto | { id: string }>(path, { method: "POST", body: body ?? {} })
  if (res.ok) return { ok: true, order: "ref" in (res.data as object) ? toAdminOrder(res.data as AdminOrderDto) : null }
  if (res.error === "not_allowed" || res.error === "not_found" || res.error === "no_delivery") return { ok: false, reason: res.error }
  if (res.error === "validation_failed") return { ok: false, reason: "invalid" }
  return { ok: false, reason: "unavailable" }
}

const order = (ref: string, rest: string) => `/admin/orders/${refPath(ref)}${rest}`

/** Checked and fine: into the delivery queue. */
export const approveOrder = (ref: string) => act(order(ref, "/approve"))
/** Back to the queue, e.g. after fixing a wrong username with the customer. */
export const requeueOrder = (ref: string) => act(order(ref, "/requeue"))
/** Full refund of what was paid, through Flutterwave. */
export const startRefund = (ref: string, reason: string) => act(order(ref, "/refund"), { reason })
export const markDisputed = (ref: string, reason: string) => act(order(ref, "/dispute"), { reason })
export const addNote = (ref: string, text: string) => act(order(ref, "/notes"), { text })
/** A refund made by hand in the Flutterwave dashboard. */
export const recordRefund = (ref: string, gatewayRef: string) => act(order(ref, "/refund/record"), { gatewayRef })
export const closeDispute = (ref: string, result: "delivered" | "refunded" | "chargeback_lost", note: string) =>
  act(order(ref, "/dispute/close"), { result, note })
