import "server-only"

import { redirect } from "next/navigation"

import { getSession, type Session } from "@/lib/auth/session"
import { backend, EMAIL_TIMEOUT_MS, isOutage, toMs, type BackendError } from "@/lib/backend"
import { toCurrency, type Currency } from "@/lib/money"
import type { OrderStatus } from "@/lib/order-status"
import { toDeliveryProblem, type PaymentMethod, type PublicOrder, type ReviewReason, type TransferAccount } from "@/lib/order-types"

/**
 * A customer's orders, from the backend. The backend owns prices, payments
 * and statuses; this app only reads them and asks for the next step. Another
 * customer's order and an unknown ref both come back as null, so refs can't
 * be probed.
 */

export type CustomerOrder = PublicOrder & {
  /** The open bank-transfer account, if any (owner only; null for order links). */
  transfer: TransferAccount | null
}

type TransferDto = Omit<TransferAccount, "expiresAt"> & { expiresAt: string }

type OrderDto = Omit<PublicOrder, "createdAt" | "expiresAt" | "events" | "deliveryProblem" | "currency"> & {
  currency?: string
  deliveryProblem?: { reason: string } | null
  createdAt: string
  expiresAt: string
  events: { status: OrderStatus; at: string }[]
  paymentMethod: PaymentMethod | null
  reviewReason: ReviewReason | null
  transfer?: TransferDto | null
}

const toTransfer = (t: TransferDto): TransferAccount => ({ ...t, expiresAt: toMs(t.expiresAt)! })

function toOrder(dto: OrderDto): CustomerOrder {
  return {
    ...dto,
    currency: toCurrency(dto.currency),
    createdAt: toMs(dto.createdAt)!,
    expiresAt: toMs(dto.expiresAt)!,
    events: dto.events.map((e) => ({ status: e.status, at: toMs(e.at)! })),
    transfer: dto.transfer ? toTransfer(dto.transfer) : null,
    deliveryProblem: toDeliveryProblem(dto.deliveryProblem),
  }
}

function unavailable(res: BackendError): never {
  throw new Error(`The orders service didn't answer (${res.error}).`)
}

/** The order without its transfer account, for the browser and polling. */
export function toPublicOrder(order: CustomerOrder): PublicOrder {
  const { transfer, ...pub } = order
  void transfer
  return pub
}

const orderPath = (ref: string, rest = "") => `/orders/${encodeURIComponent(ref.trim())}${rest}`

/** This customer's order, or null if there's no such order or it's someone else's. */
export async function findOwnOrder(session: Session, ref: string): Promise<CustomerOrder | null> {
  const res = await backend<OrderDto>(orderPath(ref), { token: session.token })
  if (res.ok) return toOrder(res.data)
  if (res.error === "not_found" || res.status === 401) return null
  return unavailable(res)
}

/** The signed-in customer's order. Sends signed-out visitors to log in and back. */
export async function getMyOrder(ref: string, returnTo: string): Promise<CustomerOrder | null> {
  const session = await getSession()
  if (!session) redirect(`/login?next=${encodeURIComponent(returnTo)}`)
  return findOwnOrder(session, ref)
}

/** An order opened from an emailed order link (no session). null if the link is wrong or expired. */
export async function findLinkedOrder(ref: string, linkToken: string): Promise<CustomerOrder | null> {
  const res = await backend<OrderDto>(`${orderPath(ref)}?t=${encodeURIComponent(linkToken)}`)
  if (res.ok) return toOrder(res.data)
  if (res.error === "not_found" || res.status === 401) return null
  return unavailable(res)
}

export const ORDER_FILTERS = ["all", "active", "delivered", "refunds"] as const
export type OrderFilter = (typeof ORDER_FILTERS)[number]

export type OrderPage = { orders: PublicOrder[]; total: number; page: number; pageCount: number }

/** One page (20) of this customer's orders, newest first. */
export async function listMyOrders(session: Session, filter: OrderFilter = "all", page = 1): Promise<OrderPage> {
  const res = await backend<{ orders: OrderDto[]; total: number; page: number; pageCount: number }>(
    `/me/orders?filter=${filter}&page=${Number.isSafeInteger(page) ? Math.min(Math.max(1, page), 10_000) : 1}`,
    { token: session.token }
  )
  if (!res.ok) return unavailable(res)
  return { ...res.data, orders: res.data.orders.map((o) => toPublicOrder(toOrder(o))) }
}

export type LimitCap = "first_order" | "per_order" | "daily"

export type PlaceResult =
  | { ok: true; order: CustomerOrder }
  | { ok: false; reason: "profile_incomplete" | "blocked" | "package_unavailable" | "idempotency_conflict" | "currency_unavailable" }
  /** The caps are in `currency`'s minor units. */
  | { ok: false; reason: "limit_exceeded"; cap: LimitCap | string; currency: Currency; maxKobo: number; remainingKobo: number | null }
  | { ok: false; reason: "invalid"; fields: { username?: string; phone?: string } }

/**
 * Creates the order at the server's price, in `currency` (null: the
 * account's country decides). The same key returns the same order, so a
 * double tap is safe.
 */
export async function placeOrder(
  session: Session,
  input: { packageId: string; username: string; phone: string | null; currency: Currency | null },
  idempotencyKey: string
): Promise<PlaceResult> {
  const res = await backend<{ order: OrderDto }>("/orders", {
    method: "POST",
    token: session.token,
    headers: { "idempotency-key": idempotencyKey },
    body: input,
  })
  if (res.ok) return { ok: true, order: toOrder(res.data.order) }
  switch (res.error) {
    case "profile_incomplete":
    case "blocked":
    case "package_unavailable":
    case "idempotency_conflict":
    case "currency_unavailable":
      return { ok: false, reason: res.error }
    case "limit_exceeded":
      return {
        ok: false,
        reason: "limit_exceeded",
        cap: String(res.cap),
        currency: toCurrency(res.currency ?? input.currency),
        maxKobo: typeof res.maxKobo === "number" ? res.maxKobo : NaN,
        remainingKobo: typeof res.remainingKobo === "number" ? res.remainingKobo : null,
      }
    case "validation_failed":
      return { ok: false, reason: "invalid", fields: (res.fields ?? {}) as { username?: string; phone?: string } }
    default:
      return unavailable(res)
  }
}

export type PaymentAttempt = {
  txRef: string
  /** In the order's currency's minor units. */
  amountKobo: number
  currency: Currency
  /** Flutterwave Inline's payment_options for this currency, e.g. "card, ussd". */
  paymentOptions: string
  customerEmail: string
}

export type AttemptResult = ({ ok: true } & PaymentAttempt) | { ok: false; reason: "not_payable" } | { ok: false; reason: "unavailable" }

/** The options an older backend leaves out: it only takes naira. */
const NAIRA_INLINE_OPTIONS = "card, ussd"

/**
 * A fresh Flutterwave tx_ref for one attempt in the Inline window (card and
 * USSD for naira, mobile money and card for cedis).
 */
export async function startPaymentAttempt(session: Session, ref: string, currency: Currency): Promise<AttemptResult> {
  const res = await backend<Omit<PaymentAttempt, "currency" | "paymentOptions"> & { currency?: string; paymentOptions?: string }>(
    orderPath(ref, "/payment-attempts"),
    {
      method: "POST",
      token: session.token,
      body: { method: currency === "GHS" ? "mobile_money" : "card" },
    }
  )
  if (res.ok) {
    return {
      ok: true,
      ...res.data,
      currency: toCurrency(res.data.currency),
      paymentOptions: res.data.paymentOptions || NAIRA_INLINE_OPTIONS,
    }
  }
  if (res.error === "not_payable" || res.error === "not_found") return { ok: false, reason: "not_payable" }
  return { ok: false, reason: "unavailable" }
}

export type TransferResult = { ok: true; transfer: TransferAccount } | { ok: false; reason: "not_payable" | "unavailable" }

/** This order's one-time bank account; the same one while it's open. */
export async function openBankTransfer(session: Session, ref: string): Promise<TransferResult> {
  const res = await backend<TransferDto>(orderPath(ref, "/bank-transfer"), { method: "POST", token: session.token })
  if (res.ok) return { ok: true, transfer: toTransfer(res.data) }
  if (res.error === "not_payable" || res.error === "not_found" || res.error === "method_unavailable")
    return { ok: false, reason: "not_payable" }
  if (res.error === "transfer_unavailable" || isOutage(res)) return { ok: false, reason: "unavailable" }
  return { ok: false, reason: "unavailable" }
}

/** Cancels an unpaid order. Refused once paid, or while a transfer account is open. */
export async function cancelMyOrder(session: Session, ref: string): Promise<"ok" | "not_cancellable" | "unavailable"> {
  const res = await backend<{ order: OrderDto }>(orderPath(ref, "/cancel"), { method: "POST", token: session.token })
  if (res.ok) return "ok"
  if (res.error === "not_cancellable" || res.error === "not_found") return "not_cancellable"
  return "unavailable"
}

export type TrackLinkResult =
  { ok: true } | { ok: false; reason: "bot_check" | "unavailable" } | { ok: false; reason: "too_soon"; retryInSeconds: number }

/** Emails a link to the order if the ref and email match. Answers the same either way. */
export async function requestOrderLink(ref: string, email: string, turnstileToken: string | null): Promise<TrackLinkResult> {
  const res = await backend("/orders/track-link", {
    method: "POST",
    timeoutMs: EMAIL_TIMEOUT_MS,
    body: { ref, email, ...(turnstileToken ? { turnstileToken } : {}) },
  })
  if (res.ok) return { ok: true }
  if (res.error === "bot_check_failed") return { ok: false, reason: "bot_check" }
  if (res.error === "too_soon") return { ok: false, reason: "too_soon", retryInSeconds: Number(res.retryInSeconds) || 60 }
  return { ok: false, reason: "unavailable" }
}
