/** Refunds page sections. Plain module: shared by the server loader and the client tabs. */
export const REFUND_TABS = ["pending", "refunded", "disputed"] as const
export type RefundTab = (typeof REFUND_TABS)[number]

export function parseRefundTab(value: unknown, fallback: RefundTab): RefundTab {
  return REFUND_TABS.find((tab) => tab === value) ?? fallback
}
