import "server-only"

import { randomUUID } from "node:crypto"

import { recordAudit } from "@/lib/admin/audit"
import { releaseForOrder } from "@/lib/admin/float"
import type { Staff } from "@/lib/admin/staff"
import { formatKobo } from "@/lib/money"
import type { OrderStatus } from "@/lib/order-status"
import { setStatus, updateOrder, type Order } from "@/lib/orders"

/**
 * Admin actions on one order. The backend will own these (and actually
 * send refunds through Flutterwave); this stand-in moves the status and
 * records who did what.
 */

const REQUEUE_FROM: OrderStatus[] = ["DELIVERY_FAILED", "DISPUTED"]
const APPROVE_FROM: OrderStatus[] = ["FLAGGED_FOR_REVIEW"]
const REFUND_FROM: OrderStatus[] = ["PAID", "QUEUED", "FLAGGED_FOR_REVIEW", "DELIVERY_FAILED", "DISPUTED"]
const DISPUTE_FROM: OrderStatus[] = ["DELIVERED", "DELIVERY_FAILED"]
export const NOTE_MAX = 500
export const REASON_MAX = 300

export type OrderActions = { approve: boolean; requeue: boolean; refund: boolean; dispute: boolean; note: boolean }

/** What this staff member can do with the order right now. */
export function orderActions(staff: Staff, order: Order): OrderActions {
  const admin = staff.role === "admin"
  return {
    approve: admin && APPROVE_FROM.includes(order.status),
    requeue: admin && REQUEUE_FROM.includes(order.status),
    refund: admin && REFUND_FROM.includes(order.status),
    dispute: admin && DISPUTE_FROM.includes(order.status),
    note: admin || staff.role === "operator",
  }
}

const actor = (staff: Staff) => ({ id: staff.id, name: staff.name })

export function refundAmount(order: Order): number {
  return order.paidKobo ?? order.totalKobo
}

/** Checked and fine: into the delivery queue. */
export function approveOrder(staff: Staff, order: Order): boolean {
  if (!orderActions(staff, order).approve) return false
  setStatus(order, "QUEUED")
  recordAudit({ actor: actor(staff), action: "order.approved", summary: "Approved after review", orderRef: order.ref })
  return true
}

/** Back to the delivery queue, e.g. after fixing a wrong username with the customer. */
export function requeueOrder(staff: Staff, order: Order): boolean {
  if (!orderActions(staff, order).requeue) return false
  setStatus(order, "QUEUED", { failure: null, claim: null, lapsedClaimStaffId: null })
  recordAudit({ actor: actor(staff), action: "order.requeued", summary: "Put back in the delivery queue", orderRef: order.ref })
  return true
}

/** Full refund of what was paid. The backend sends it through Flutterwave. */
export function startRefund(staff: Staff, order: Order, reason: string): boolean {
  if (!orderActions(staff, order).refund) return false
  const amountKobo = refundAmount(order)
  setStatus(order, "REFUND_PENDING", {
    refund: { amountKobo, reason, staffName: staff.name, requestedAt: Date.now(), gatewayRef: null, completedAt: null },
  })
  releaseForOrder(order.ref, "Refund started", staff.name)
  recordAudit({
    actor: actor(staff),
    action: "order.refund_started",
    summary: `Started a refund of ${formatKobo(amountKobo)}`,
    orderRef: order.ref,
    detail: { amountKobo, reason, fromStatus: order.events.at(-2)?.status ?? null },
  })
  return true
}

export function markDisputed(staff: Staff, order: Order, reason: string): boolean {
  if (!orderActions(staff, order).dispute) return false
  setStatus(order, "DISPUTED", { dispute: { reason, staffName: staff.name, at: Date.now(), outcome: null } })
  recordAudit({ actor: actor(staff), action: "order.disputed", summary: "Marked disputed", orderRef: order.ref, detail: { reason } })
  return true
}

export function addNote(staff: Staff, order: Order, text: string): boolean {
  if (!orderActions(staff, order).note) return false
  updateOrder(order.ref, { notes: [...order.notes, { id: randomUUID(), staffName: staff.name, text, at: Date.now() }] })
  recordAudit({ actor: actor(staff), action: "order.note_added", summary: "Added a note", orderRef: order.ref })
  return true
}
