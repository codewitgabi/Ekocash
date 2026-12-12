import type { OrderStatus } from "@/lib/order-status"

/**
 * What the browser may see of an order (status page, checkout, polling).
 * Built only by toPublicOrder() on the server.
 */

export type PaymentMethod = "card" | "ussd" | "bank_transfer"

/** Why an order is held for a quick check. */
export type ReviewReason = "underpaid" | "overpaid" | "late_payment" | "first_large" | "velocity" | "blocklist" | "payment_not_found"

export type OrderEvent = { status: OrderStatus; at: number }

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
