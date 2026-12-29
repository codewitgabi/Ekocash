import type { Currency } from "@/lib/money"
import type { OrderStatus } from "@/lib/order-status"

/**
 * What the browser may see of an order (status page, checkout, polling).
 * Built only by toPublicOrder() on the server.
 */

export type PaymentMethod = "card" | "ussd" | "bank_transfer" | "mobile_money"

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  card: "Card",
  ussd: "USSD",
  bank_transfer: "Bank transfer",
  mobile_money: "Mobile money",
}

/** Why an order is held for a quick check. */
export type ReviewReason = "underpaid" | "overpaid" | "late_payment" | "first_large" | "velocity" | "blocklist" | "payment_not_found"

export type OrderEvent = { status: OrderStatus; at: number }

/** Why automatic delivery couldn't go through; the order is then refunded. */
export type DeliveryProblemReason = "username_not_found" | "cannot_receive" | "other"

/** Completes "We couldn't deliver this order because …". */
export const DELIVERY_PROBLEM_TEXT: Record<DeliveryProblemReason, string> = {
  username_not_found: "the username wasn't found in the game",
  cannot_receive: "that game account can't receive Game Naira right now",
  other: "the delivery couldn't go through",
}

/** The backend may add reasons; any the site has no wording for reads as "other". */
export function toDeliveryProblem(value: { reason?: unknown } | null | undefined): { reason: DeliveryProblemReason } | null {
  if (!value) return null
  const reason = value.reason
  return {
    reason: typeof reason === "string" && Object.hasOwn(DELIVERY_PROBLEM_TEXT, reason) ? (reason as DeliveryProblemReason) : "other",
  }
}

/** Bank transfer is for naira orders only, so the amount is always in kobo. */
export type TransferAccount = {
  accountNumber: string
  bankName: string
  accountName: string | null
  amountKobo: number
  expiresAt: number
}

export type PublicOrder = {
  ref: string
  packageId: string
  packageName: string
  units: number
  /** Fixed when the order is placed. Every amount below is in its minor units (kobo or pesewas). */
  currency: Currency
  priceKobo: number
  feeKobo: number
  totalKobo: number
  username: string
  status: OrderStatus
  createdAt: number
  expiresAt: number
  events: OrderEvent[]
  paymentMethod: PaymentMethod | null
  paidKobo: number | null
  reviewReason: ReviewReason | null
  /** The last card/USSD attempt was declined; the order can still be paid. */
  lastAttemptFailed: boolean
  /** Set when automatic delivery couldn't go through and the order is refunded. */
  deliveryProblem: { reason: DeliveryProblemReason } | null
}

/** Statuses after which the order page stops checking for changes. */
export const FINAL_STATUSES = ["DELIVERED", "REFUNDED", "EXPIRED", "PAYMENT_FAILED", "DELIVERY_FAILED"] as const

export function isFinal(status: OrderStatus): boolean {
  return (FINAL_STATUSES as readonly OrderStatus[]).includes(status)
}

/** Paid, in any later state: checkout has nothing more to do. */
export function isPastPayment(status: OrderStatus): boolean {
  return !["CREATED", "AWAITING_PAYMENT", "EXPIRED", "PAYMENT_FAILED"].includes(status)
}
