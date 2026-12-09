export const SUPPORT_TOPICS = ["Payment", "Delivery", "Refund", "Other"] as const
export type SupportTopic = (typeof SUPPORT_TOPICS)[number]
