import "server-only"

import { recordAudit } from "@/lib/admin/audit"
import { releaseForOrder, reservationFor, reserveForOrder, spendForOrder } from "@/lib/admin/float"
import { startOfLagosDay } from "@/lib/admin/overview"
import { CLAIM_MINUTES, type QueueOrder, type QueueSnapshot } from "@/lib/admin/queue-types"
import type { Staff } from "@/lib/admin/staff"
import type { OrderStatus } from "@/lib/order-status"
import { allOrders, findOrder, setStatus, updateOrder, type Order } from "@/lib/orders"

/**
 * The delivery queue: claim an order, send the game cash, record proof.
 * Works on the orders stand-in; the backend's queue API will take over
 * these rules. Claiming holds the order's units in a float account; a
 * lapsed claim keeps the hold, since the units may already have been sent.
 */

const CLAIM_MS = CLAIM_MINUTES * 60_000
const WAITING: OrderStatus[] = ["PAID", "QUEUED"]
const IN_QUEUE: OrderStatus[] = ["PAID", "QUEUED", "DELIVERING"]

const REVIEW_LABELS: Record<string, string> = {
  underpaid: "Paid less than the total",
  overpaid: "Paid more than the total",
  late_payment: "Paid after the order expired",
}

const actor = (staff: Staff) => ({ id: staff.id, name: staff.name })

function paidAt(order: Order): number {
  return order.events.find((event) => ["PAID", "QUEUED", "FLAGGED_FOR_REVIEW"].includes(event.status))?.at ?? order.createdAt
}

/** Puts orders back in the queue when their claim has run out. */
export function releaseLapsedClaims(now: number) {
  for (const order of allOrders()) {
    if (order.status !== "DELIVERING" || !order.claim || now - order.claim.at < CLAIM_MS) continue
    setStatus(order, "QUEUED", { claim: null, lapsedClaimStaffId: order.claim.staffId })
    recordAudit({
      actor: null,
      action: "order.claim_lapsed",
      summary: `${order.claim.staffName}'s claim ran out; back in the queue`,
      orderRef: order.ref,
    })
  }
}

function toQueueOrder(order: Order, firstPaidRefs: Set<string>): QueueOrder {
  const status = order.status === "PAID" ? "QUEUED" : order.status
  return {
    ref: order.ref,
    username: order.username,
    units: order.units,
    packageName: order.packageName,
    totalKobo: order.totalKobo,
    status: status as QueueOrder["status"],
    paidAt: paidAt(order),
    firstOrder: firstPaidRefs.has(order.ref),
    claimedBy: order.claim ? { id: order.claim.staffId, name: order.claim.staffName } : null,
    claimedAt: order.claim?.at ?? null,
    flagReason: order.status === "FLAGGED_FOR_REVIEW" && order.reviewReason ? REVIEW_LABELS[order.reviewReason] : null,
    finishedAt: order.delivery?.at ?? order.failure?.at ?? null,
    sendFrom: reservationFor(order.ref)?.accountLabel ?? null,
  }
}

/** Refs of each customer's first paid order. */
function firstPaidOrders(orders: Order[]): Set<string> {
  const first = new Map<string, Order>()
  for (const order of orders) {
    if (["CREATED", "AWAITING_PAYMENT", "EXPIRED", "PAYMENT_FAILED"].includes(order.status)) continue
    const earlier = first.get(order.email)
    if (!earlier || paidAt(order) < paidAt(earlier)) first.set(order.email, order)
  }
  return new Set([...first.values()].map((order) => order.ref))
}

export function queueSnapshot(staff: Staff, now: number): QueueSnapshot {
  releaseLapsedClaims(now)
  const orders = allOrders()
  const firsts = firstPaidOrders(orders)
  const view = (list: Order[]) => list.map((order) => toQueueOrder(order, firsts))
  const oldestFirst = (a: Order, b: Order) => paidAt(a) - paidAt(b)
  const since = startOfLagosDay(now)

  const current =
    orders.find((order) => order.status === "DELIVERING" && order.claim?.staffId === staff.id) ??
    orders.find((order) => WAITING.includes(order.status) && !order.claim && order.lapsedClaimStaffId === staff.id) ??
    null
  const finishedByMe = orders
    .filter((order) => (order.delivery?.staffId === staff.id && order.delivery.at >= since) || (order.failure?.staffId === staff.id && order.failure.at >= since))
    .sort((a, b) => (b.delivery?.at ?? b.failure?.at ?? 0) - (a.delivery?.at ?? a.failure?.at ?? 0))

  return {
    serverNow: now,
    queued: view(orders.filter((order) => IN_QUEUE.includes(order.status)).sort(oldestFirst)),
    mine: view(current ? [current, ...finishedByMe] : finishedByMe),
    flagged: view(orders.filter((order) => order.status === "FLAGGED_FOR_REVIEW").sort(oldestFirst)),
    current: current ? toQueueOrder(current, firsts) : null,
    currentLapsed: current !== null && current.status !== "DELIVERING",
  }
}

export type QueueResult =
  | { ok: true }
  | {
      ok: false
      reason: "busy" | "empty" | "no_float" | "not_found" | "not_waiting" | "not_yours" | "no_proof" | "amount_mismatch" | "note_needed"
      claimedBy?: string
    }

/** Holds the units, then claims. False if no float account can cover the order. */
function claim(staff: Staff, order: Order, now: number): boolean {
  if (!reserveForOrder(order, staff.name)) return false
  setStatus(order, "DELIVERING", { claim: { staffId: staff.id, staffName: staff.name, at: now }, lapsedClaimStaffId: null })
  recordAudit({ actor: actor(staff), action: "order.claimed", summary: "Claimed for delivery", orderRef: order.ref })
  return true
}

/**
 * Claims `ref`, or else the oldest waiting order the float can cover (so one
 * big order doesn't hold up the rest). One claim per operator at a time.
 */
export function claimOrder(staff: Staff, ref: string | null): QueueResult {
  const now = Date.now()
  releaseLapsedClaims(now)
  const orders = allOrders()
  if (orders.some((order) => order.status === "DELIVERING" && order.claim?.staffId === staff.id)) return { ok: false, reason: "busy" }

  if (!ref) {
    const waiting = orders.filter((o) => WAITING.includes(o.status) && !o.claim).sort((a, b) => paidAt(a) - paidAt(b))
    if (waiting.length === 0) return { ok: false, reason: "empty" }
    return waiting.some((order) => claim(staff, order, now)) ? { ok: true } : { ok: false, reason: "no_float" }
  }

  const order = findOrder(ref)
  if (!order) return { ok: false, reason: "not_found" }
  if (!WAITING.includes(order.status) || order.claim) return { ok: false, reason: "not_waiting", claimedBy: order.claim?.staffName }
  return claim(staff, order, now) ? { ok: true } : { ok: false, reason: "no_float" }
}

/** The order this staff member may finish: their live claim, or their lapsed one nobody else took. */
function finishable(staff: Staff, ref: string): { order: Order } | { error: QueueResult } {
  releaseLapsedClaims(Date.now())
  const order = findOrder(ref)
  if (!order) return { error: { ok: false, reason: "not_found" } }
  if (order.status === "DELIVERING" && order.claim?.staffId === staff.id) return { order }
  if (WAITING.includes(order.status) && !order.claim && order.lapsedClaimStaffId === staff.id) return { order }
  return { error: { ok: false, reason: "not_yours", claimedBy: order.claim?.staffName } }
}

/** Keeps the claim for another CLAIM_MINUTES (or takes back a lapsed one nobody else took). */
export function extendClaim(staff: Staff, ref: string): QueueResult {
  const found = finishable(staff, ref)
  if ("error" in found) return found.error
  const { order } = found
  const now = Date.now()
  if (order.status !== "DELIVERING") {
    return claim(staff, order, now) ? { ok: true } : { ok: false, reason: "no_float" }
  }
  updateOrder(order.ref, { claim: { staffId: staff.id, staffName: staff.name, at: now } })
  recordAudit({ actor: actor(staff), action: "order.claim_extended", summary: "Kept the claim", orderRef: order.ref })
  return { ok: true }
}

/** Back to the queue for someone else. Admins can release anyone's claim. */
export function releaseClaim(staff: Staff, ref: string): QueueResult {
  const order = findOrder(ref)
  if (!order || order.status !== "DELIVERING" || !order.claim) return { ok: false, reason: "not_found" }
  if (order.claim.staffId !== staff.id && staff.role !== "admin") return { ok: false, reason: "not_yours", claimedBy: order.claim.staffName }
  const owner = order.claim.staffName
  setStatus(order, "QUEUED", { claim: null, lapsedClaimStaffId: null })
  releaseForOrder(order.ref, owner === staff.name ? "Claim released" : `${owner}'s claim released`, staff.name)
  recordAudit({
    actor: actor(staff),
    action: "order.released",
    summary: owner === staff.name ? "Released the claim" : `Released ${owner}'s claim`,
    orderRef: order.ref,
  })
  return { ok: true }
}

export type DeliveryInput = { proofRef: string | null; proofImageId: string | null; unitsSent: number }

/** Only with proof, and only for exactly the units ordered. */
export function markDelivered(staff: Staff, ref: string, input: DeliveryInput): QueueResult {
  const found = finishable(staff, ref)
  if ("error" in found) return found.error
  const { order } = found
  if (!input.proofRef && !input.proofImageId) return { ok: false, reason: "no_proof" }
  if (input.unitsSent !== order.units) return { ok: false, reason: "amount_mismatch" }

  const at = Date.now()
  setStatus(order, "DELIVERED", {
    claim: null,
    lapsedClaimStaffId: null,
    delivery: { staffId: staff.id, staffName: staff.name, ...input, at },
  })
  spendForOrder(order, staff.name)
  recordAudit({ actor: actor(staff), action: "order.delivered", summary: "Marked delivered", orderRef: order.ref })
  return { ok: true }
}

export function markFailed(staff: Staff, ref: string, reason: string, reasonLabel: string, note: string | null): QueueResult {
  const found = finishable(staff, ref)
  if ("error" in found) return found.error
  if (reason === "other" && !note) return { ok: false, reason: "note_needed" }

  setStatus(found.order, "DELIVERY_FAILED", {
    claim: null,
    lapsedClaimStaffId: null,
    failure: { staffId: staff.id, staffName: staff.name, reason, note, at: Date.now() },
  })
  releaseForOrder(ref, "Delivery failed", staff.name)
  recordAudit({ actor: actor(staff), action: "order.delivery_failed", summary: `Delivery failed: ${reasonLabel}`, orderRef: ref })
  return { ok: true }
}
