import "server-only"

import { recordAudit } from "@/lib/admin/audit"
import { EVIDENCE_MAX_FILES } from "@/lib/admin/evidence"
import { refundAmount, startRefund } from "@/lib/admin/order-actions"
import type { Staff } from "@/lib/admin/staff"
import { formatKobo } from "@/lib/money"
import { allOrders, setStatus, updateOrder, type DisputeOutcome, type EvidenceRef, type Order } from "@/lib/orders"

/**
 * Refunds and disputes. The backend will send refunds through Flutterwave
 * and mark them done from its webhook; this stand-in moves the status and
 * records who did what.
 */

export const OUTCOME_LABELS: Record<DisputeOutcome, string> = {
  delivered: "Customer got it: kept as delivered",
  refunded: "Refunded the customer",
  chargeback_lost: "Chargeback lost: the bank took the money back",
}

const actor = (staff: Staff) => ({ id: staff.id, name: staff.name })
const statusAt = (order: Order, status: Order["status"]) => order.events.findLast((e) => e.status === status)?.at ?? order.createdAt

export function refundsView() {
  const orders = allOrders()
  const by = (status: Order["status"]) => orders.filter((o) => o.status === status)
  return {
    pending: by("REFUND_PENDING").sort((a, b) => statusAt(a, "REFUND_PENDING") - statusAt(b, "REFUND_PENDING")),
    refunded: by("REFUNDED").sort((a, b) => statusAt(b, "REFUNDED") - statusAt(a, "REFUNDED")),
    disputed: by("DISPUTED").sort((a, b) => (a.dispute?.at ?? 0) - (b.dispute?.at ?? 0)),
  }
}

export function disputeCount(): number {
  return allOrders().filter((o) => o.status === "DISPUTED").length
}

export type RefundsResult = { ok: true } | { ok: false; reason: "not_allowed" | "no_delivery" | "too_many_files" }

/** A refund someone made in the Flutterwave dashboard: closes the pending refund with its ID. */
export function recordRefundDone(staff: Staff, order: Order, gatewayRef: string): RefundsResult {
  if (order.status !== "REFUND_PENDING" || !order.refund) return { ok: false, reason: "not_allowed" }
  const completedAt = Date.now()
  setStatus(order, "REFUNDED", { refund: { ...order.refund, gatewayRef, completedAt } })
  recordAudit({
    actor: actor(staff),
    action: "order.refund_recorded",
    summary: `Recorded the Flutterwave refund of ${formatKobo(order.refund.amountKobo)}`,
    orderRef: order.ref,
    detail: { gatewayRef, amountKobo: order.refund.amountKobo },
  })
  return { ok: true }
}

/** Closes a dispute one of three ways. "delivered" needs a recorded delivery. */
export function resolveDispute(staff: Staff, order: Order, result: DisputeOutcome, note: string): RefundsResult {
  if (order.status !== "DISPUTED" || !order.dispute) return { ok: false, reason: "not_allowed" }
  const outcome = { result, note, staffName: staff.name, at: Date.now() }
  const dispute = { ...order.dispute, outcome }

  if (result === "delivered") {
    if (!order.delivery) return { ok: false, reason: "no_delivery" }
    setStatus(order, "DELIVERED", { dispute })
  } else if (result === "refunded") {
    if (!startRefund(staff, order, note)) return { ok: false, reason: "not_allowed" }
    updateOrder(order.ref, { dispute })
  } else {
    const amountKobo = refundAmount(order)
    setStatus(order, "REFUNDED", {
      dispute,
      refund: { amountKobo, reason: `Chargeback lost: ${note}`, staffName: staff.name, requestedAt: outcome.at, gatewayRef: null, completedAt: outcome.at },
    })
  }

  recordAudit({
    actor: actor(staff),
    action: "order.dispute_resolved",
    summary: `Closed the dispute: ${OUTCOME_LABELS[result].toLowerCase()}`,
    orderRef: order.ref,
    detail: { result, note },
  })
  return { ok: true }
}

/** Evidence can be added while an order has a dispute (open or closed). */
export function canAddEvidence(order: Order): boolean {
  return order.dispute !== null && order.evidence.length < EVIDENCE_MAX_FILES
}

export function addEvidence(staff: Staff, order: Order, file: Omit<EvidenceRef, "staffName" | "at">): RefundsResult {
  if (!order.dispute) return { ok: false, reason: "not_allowed" }
  if (order.evidence.length >= EVIDENCE_MAX_FILES) return { ok: false, reason: "too_many_files" }
  updateOrder(order.ref, { evidence: [...order.evidence, { ...file, staffName: staff.name, at: Date.now() }] })
  recordAudit({
    actor: actor(staff),
    action: "order.evidence_added",
    summary: `Added evidence: ${file.name}`,
    orderRef: order.ref,
    detail: { fileId: file.id, type: file.type, size: file.size, note: file.note },
  })
  return { ok: true }
}
