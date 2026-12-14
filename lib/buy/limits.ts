import "server-only"

import type { Session } from "@/lib/auth/session"
import { backend } from "@/lib/backend"
import type { LimitCap } from "@/lib/customer-orders"
import { formatKobo } from "@/lib/money"

/**
 * The customer's order caps for a package (GET /me/order-limits). The
 * backend knows today's spend by Lagos day; nothing is worked out here.
 */

export type LimitCheck = { status: "ok" } | { status: "near"; message: string } | { status: "over"; message: string }

const GENERIC_LIMIT = "This order is over your limit. Pick a smaller package, or try again tomorrow."

/** What a cap means for the customer. `remainingKobo` (daily only) is what's left before this order. */
export function overLimitMessage(cap: LimitCap | string, maxKobo: number, remainingKobo: number | null): string {
  if (!Number.isFinite(maxKobo)) return GENERIC_LIMIT
  switch (cap) {
    case "first_order":
      return `First orders are capped at ${formatKobo(maxKobo)}. Pick a smaller package.`
    case "per_order":
      return `Each order is capped at ${formatKobo(maxKobo)}. Pick a smaller package.`
    case "daily": {
      const left = remainingKobo && remainingKobo > 0 ? ` You have ${formatKobo(remainingKobo)} left today.` : ""
      return `This would take you past today's limit of ${formatKobo(maxKobo)}.${left} You can order again tomorrow, or pick a smaller package.`
    }
    default:
      return GENERIC_LIMIT
  }
}

type LimitsDto =
  | { status: "ok" }
  | { status: "near"; cap: "daily"; maxKobo: number; remainingKobo: number }
  | { status: "over"; cap: LimitCap; maxKobo: number; remainingKobo?: number }

/**
 * Checks a package against the caps before checkout. An unknown package, or a
 * backend that can't answer, counts as "ok": placing the order checks again.
 */
export async function checkOrderLimits(session: Session, packageId: string): Promise<LimitCheck> {
  const res = await backend<LimitsDto>(`/me/order-limits?packageId=${encodeURIComponent(packageId)}`, { token: session.token })
  if (!res.ok) return { status: "ok" }
  const d = res.data
  if (d.status === "near") {
    if (!Number.isFinite(d.remainingKobo) || !Number.isFinite(d.maxKobo)) return { status: "ok" }
    return {
      status: "near",
      message: `After this order you'll have ${formatKobo(d.remainingKobo)} left of today's ${formatKobo(d.maxKobo)} limit.`,
    }
  }
  if (d.status === "over") return { status: "over", message: overLimitMessage(d.cap, d.maxKobo, d.remainingKobo ?? null) }
  return { status: "ok" }
}
