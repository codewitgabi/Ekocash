/** Delivery queue types and rules shared by the server and the queue screen. */

/** A claim is released if the order isn't finished within this time. */
export const CLAIM_MINUTES = 10
/** Paid-to-now timer turns amber, then red. */
export const SLA_WARN_MINUTES = 5
export const SLA_LATE_MINUTES = 10
/** Screenshots are shrunk in the browser first; this is the most the server accepts. */
export const PROOF_IMAGE_MAX_BYTES = 900 * 1024
export const PROOF_REF_MAX = 64

export const FAIL_REASONS = [
  { value: "username_not_found", label: "Username not found in the game" },
  { value: "cannot_receive", label: "Account can't receive game cash" },
  { value: "not_enough_float", label: "Not enough game cash to send" },
  { value: "game_unavailable", label: "Game down or not responding" },
  { value: "other", label: "Something else" },
] as const

export type FailReason = (typeof FAIL_REASONS)[number]["value"]

export type QueueOrder = {
  ref: string
  username: string
  units: number
  packageName: string
  totalKobo: number
  status: "PAID" | "QUEUED" | "DELIVERING" | "DELIVERED" | "DELIVERY_FAILED" | "FLAGGED_FOR_REVIEW"
  paidAt: number
  /** The customer's first paid order. */
  firstOrder: boolean
  claimedBy: { id: string; name: string } | null
  claimedAt: number | null
  /** Why it's held, for flagged orders. */
  flagReason: string | null
  finishedAt: number | null
  /** The float account holding this order's units. */
  sendFrom: string | null
}

export type QueueSnapshot = {
  serverNow: number
  /** Waiting and being delivered, oldest paid first. */
  queued: QueueOrder[]
  /** This operator's claim and what they finished today. */
  mine: QueueOrder[]
  flagged: QueueOrder[]
  /** The order this operator is delivering, if any. */
  current: QueueOrder | null
  /**
   * Their claim on `current` ran out and it's back in the queue. They can
   * still record a delivery they made, or take it back.
   */
  currentLapsed: boolean
}
