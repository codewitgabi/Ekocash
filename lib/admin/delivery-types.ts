/** Automatic delivery types and rules shared by the server and the console. No server imports. */

export type DeliveryState = "running" | "paused"

/** Who paused delivery: an admin, or the system after repeated failures. */
export type DeliveryPause = {
  reason: string | null
  by: "staff" | "system"
  staffName: string | null
  at: number
}

export type DeliveryControl = {
  state: DeliveryState
  /** Set while paused. */
  pause: DeliveryPause | null
  /** The system goes through every step without sending anything in the game. */
  dryRun: boolean
  /** The latest check that the game can be reached and the float accounts are signed in. */
  health: { ok: boolean; checkedAt: number; message: string | null }
  /** Rates as 0–1, or null when nothing was attempted in the last hour. */
  lastHour: { attempts: number; successRate: number | null; unconfirmedRate: number | null }
  /** Sends today (Lagos day) per float account. */
  accounts: { id: string; label: string; sendsToday: number }[]
  /** Deliveries waiting for an admin to decide whether they arrived. */
  unconfirmed: number
}

export const DELIVERY_TABS = [
  { value: "unconfirmed", label: "Unconfirmed" },
  { value: "failed", label: "Failed / refunded" },
  { value: "delivered", label: "Delivered" },
] as const

export type DeliveryTab = (typeof DELIVERY_TABS)[number]["value"]

export function parseDeliveryTab(value: string | string[] | undefined): DeliveryTab {
  const v = Array.isArray(value) ? value[0] : value
  return DELIVERY_TABS.some((t) => t.value === v) ? (v as DeliveryTab) : "unconfirmed"
}

export type DeliveryOutcome = "unconfirmed" | "refund_pending" | "refunded" | "failed" | "delivered"

export type DeliveryRow = {
  ref: string
  username: string
  units: number
  attempts: number
  lastErrorCode: string | null
  outcome: DeliveryOutcome
  /** When the outcome was reached (or the last attempt, while unconfirmed). */
  at: number
  floatAccount: string | null
  txRef: string | null
}

export type DeliveryList = {
  tab: DeliveryTab
  items: DeliveryRow[]
  page: number
  pageSize: number
  total: number
  counts: Record<DeliveryTab, number>
}

export type AttemptOutcome = "sent" | "failed" | "unconfirmed"

export type DeliveryAttempt = {
  n: number
  at: number
  outcome: AttemptOutcome
  errorCode: string | null
  /** The game's reply with personal data removed, for diagnosing failures. */
  response: string | null
  floatAccount: string | null
  durationMs: number | null
}

/** An admin's decision on an unconfirmed delivery. Older hand deliveries also appear as "sent". */
export type DeliveryResolution = {
  result: "sent" | "not_sent"
  txRef: string | null
  note: string | null
  staffName: string
  at: number
  /** Screenshot proof, on older orders delivered by hand before delivery was automatic. */
  proofImageId: string | null
}

export type AdminDelivery = {
  floatAccount: string | null
  txRef: string | null
  deliveredAt: number | null
  attempts: DeliveryAttempt[]
  resolution: DeliveryResolution | null
}

export const PAUSE_REASON_MAX = 200
export const RESUME_REASON_MIN = 10
export const TX_REF_MAX = 64
export const RESOLVE_NOTE_MAX = 300

const ERROR_LABELS: Record<string, string> = {
  username_not_found: "Username not found",
  cannot_receive: "Account can't receive",
  not_enough_float: "Not enough float",
  game_unavailable: "Game not responding",
  timeout: "No reply in time",
  rate_limited: "Game rate limit",
  session_expired: "Float account signed out",
  unknown: "Unknown error",
}

/** Staff wording for an error code; unknown codes show as they are. */
export function deliveryErrorLabel(code: string | null): string | null {
  return code ? (ERROR_LABELS[code] ?? code) : null
}

export const OUTCOME_LABELS: Record<DeliveryOutcome, string> = {
  unconfirmed: "Unconfirmed",
  refund_pending: "Refund pending",
  refunded: "Refunded",
  failed: "Failed",
  delivered: "Delivered",
}
