import type { ReviewReason } from "@/lib/order-types"

/** Staff-facing names for why an order was held. Customers see a neutral message instead. */
export const REVIEW_LABELS: Record<ReviewReason, string> = {
  underpaid: "Paid less than the total",
  overpaid: "Paid more than the total",
  late_payment: "Paid after the order expired",
  first_large: "Large first order",
  velocity: "Many orders in a short time",
  blocklist: "Matches the blocklist",
  payment_not_found: "Flutterwave doesn't show this payment",
}

export function reviewLabel(reason: string | null): string | null {
  return reason ? (REVIEW_LABELS[reason as ReviewReason] ?? reason) : null
}
