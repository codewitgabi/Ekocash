import "server-only"

import { randomInt } from "node:crypto"

import type { OrderStatus } from "@/lib/order-status"
import type { OrderEvent, PublicOrder, TransferAccount } from "@/lib/order-types"

/**
 * Orders (POST /orders, GET /orders/[ref]).
 * Kept in server memory until the backend's orders API is ready, so they
 * reset when the server restarts. The backend owns payments: it verifies
 * them with Flutterwave and moves orders to PAID / QUEUED / FLAGGED. This
 * app only ever reads that status. Prices are copied from the server's
 * package list at creation; nothing here trusts a price from the browser.
 */

export type Order = Omit<PublicOrder, "status" | "events"> & {
  email: string
  phone: string | null
  status: OrderStatus
  events: OrderEvent[]
  /** The one-time account the backend gets from Flutterwave for bank transfer. */
  transfer: TransferAccount | null
  /** The operator delivering it right now (status DELIVERING). */
  claim: { staffId: string; staffName: string; at: number } | null
  /** Whose claim ran out last, so they can still record a delivery they made. */
  lapsedClaimStaffId: string | null
  delivery: Delivery | null
  failure: DeliveryFailure | null
  /** Set by the backend once Flutterwave confirms the payment. */
  payment: PaymentRecord | null
  refund: RefundRecord | null
  dispute: Dispute | null
  /** Files staff attached for a dispute or chargeback (screenshots, chats, PDFs). */
  evidence: EvidenceRef[]
  /** Staff-only notes, oldest first. */
  notes: OrderNote[]
}

export type PaymentRecord = {
  /** Flutterwave's transaction ID. */
  gatewayRef: string
  /** card, ussd, bank_transfer… as Flutterwave reports it. */
  channel: string
  amountKobo: number
  verifiedAt: number
  /** The webhook payload as received, for checking disputes. */
  rawEvent: unknown
}

export type RefundRecord = {
  amountKobo: number
  reason: string
  staffName: string
  requestedAt: number
  /** Flutterwave's refund ID, once the backend has made it. */
  gatewayRef: string | null
  completedAt: number | null
}

export type DisputeOutcome = "delivered" | "refunded" | "chargeback_lost"

export type Dispute = {
  reason: string
  staffName: string
  at: number
  outcome: { result: DisputeOutcome; note: string; staffName: string; at: number } | null
}

export type EvidenceRef = { id: string; name: string; type: string; size: number; note: string | null; staffName: string; at: number }

export type OrderNote = { id: string; staffName: string; text: string; at: number }

/** What the operator recorded when the game cash was sent. */
export type Delivery = {
  staffId: string
  staffName: string
  /** The in-game transaction ID, if the game showed one. */
  proofRef: string | null
  /** Screenshot of the transfer, see lib/admin/proofs.ts. */
  proofImageId: string | null
  unitsSent: number
  at: number
}

export type DeliveryFailure = {
  staffId: string
  staffName: string
  reason: string
  note: string | null
  at: number
}

const PAY_WITHIN_MS = 30 * 60_000
const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789" // no 0/O, 1/I

const store = ((globalThis as { __ekOrders?: Map<string, Order> }).__ekOrders ??= new Map())

// Orders kept across a dev reload may predate newer fields.
for (const order of store.values()) {
  order.claim ??= null
  order.lapsedClaimStaffId ??= null
  order.delivery ??= null
  order.failure ??= null
  order.payment ??= null
  order.refund ??= null
  order.dispute ??= null
  if (order.dispute) order.dispute.outcome ??= null
  order.evidence ??= []
  order.notes ??= []
}

function newRef(): string {
  let ref: string
  do {
    ref = "EK-" + Array.from({ length: 6 }, () => REF_ALPHABET[randomInt(REF_ALPHABET.length)]).join("")
  } while (store.has(ref))
  return ref
}

type NewOrder = Pick<Order, "email" | "phone" | "packageId" | "packageName" | "units" | "priceKobo" | "username">

export function createOrder(input: NewOrder): Order {
  const now = Date.now()
  const order: Order = {
    ...input,
    ref: newRef(),
    feeKobo: 0,
    totalKobo: input.priceKobo,
    status: "AWAITING_PAYMENT",
    createdAt: now,
    expiresAt: now + PAY_WITHIN_MS,
    events: [{ status: "CREATED", at: now }],
    paymentMethod: null,
    paidKobo: null,
    reviewReason: null,
    lastAttemptFailed: false,
    transfer: null,
    claim: null,
    lapsedClaimStaffId: null,
    delivery: null,
    failure: null,
    payment: null,
    refund: null,
    dispute: null,
    evidence: [],
    notes: [],
  }
  store.set(order.ref, order)
  return order
}

export function findOrder(ref: string): Order | null {
  return store.get(ref.toUpperCase()) ?? null
}

/** Orders this customer has placed, newest first. */
export function ordersFor(email: string): Order[] {
  return [...store.values()].filter((o) => o.email === email).sort((a, b) => b.createdAt - a.createdAt)
}

/** Every order, newest first. (Staff pages; the backend will page and filter.) */
export function allOrders(): Order[] {
  return [...store.values()].sort((a, b) => b.createdAt - a.createdAt)
}

export function updateOrder(ref: string, change: Partial<Order>): Order | null {
  const order = store.get(ref)
  if (!order) return null
  const next = { ...order, ...change }
  store.set(ref, next)
  return next
}

/** Moves to a new status and records when it happened. */
export function setStatus(order: Order, status: OrderStatus, change: Partial<Order> = {}): Order {
  const at = Date.now()
  return updateOrder(order.ref, { ...change, status, events: [...order.events, { status, at }] }) ?? order
}

/** Unpaid and past its pay-by time: closed. (The backend will do this itself.) */
export function expireIfDue(order: Order, now: number): Order {
  return order.status === "AWAITING_PAYMENT" && now >= order.expiresAt ? setStatus(order, "EXPIRED") : order
}

export function toPublicOrder(order: Order): PublicOrder {
  return {
    ref: order.ref,
    packageId: order.packageId,
    packageName: order.packageName,
    units: order.units,
    priceKobo: order.priceKobo,
    feeKobo: order.feeKobo,
    totalKobo: order.totalKobo,
    username: order.username,
    status: order.status,
    createdAt: order.createdAt,
    expiresAt: order.expiresAt,
    events: order.events,
    paymentMethod: order.paymentMethod,
    paidKobo: order.paidKobo,
    reviewReason: order.reviewReason,
    lastAttemptFailed: order.lastAttemptFailed,
  }
}
