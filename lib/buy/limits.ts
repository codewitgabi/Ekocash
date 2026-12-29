import "server-only"

import type { Session } from "@/lib/auth/session"
import { backend } from "@/lib/backend"
import type { LimitCap } from "@/lib/customer-orders"
import { CURRENCY_NAMES, formatMoney, toCurrency, type Country, type Currency } from "@/lib/money"
import { buyableCurrencies, type GamePackage } from "@/lib/packages"

/**
 * The customer's order caps for a package (GET /me/order-limits). The
 * backend knows today's spend by Lagos day; nothing is worked out here.
 */

export type LimitCheck = { status: "ok" } | { status: "near"; message: string } | { status: "over"; message: string }

const GENERIC_LIMIT = "This order is over your limit. Pick a smaller package, or try again tomorrow."

/**
 * What a cap means for the customer. Amounts are in `currency`'s minor units;
 * `remainingKobo` (daily only) is what's left before this order.
 */
export function overLimitMessage(cap: LimitCap | string, currency: Currency, maxKobo: number, remainingKobo: number | null): string {
  if (!Number.isFinite(maxKobo)) return GENERIC_LIMIT
  const money = (minor: number) => formatMoney(minor, currency)
  switch (cap) {
    case "first_order":
      return `First orders are capped at ${money(maxKobo)}. Pick a smaller package.`
    case "per_order":
      return `Each order is capped at ${money(maxKobo)}. Pick a smaller package.`
    case "daily": {
      const left = remainingKobo && remainingKobo > 0 ? ` You have ${money(remainingKobo)} left today.` : ""
      return `This would take you past today's limit of ${money(maxKobo)}.${left} You can order again tomorrow, or pick a smaller package.`
    }
    default:
      return GENERIC_LIMIT
  }
}

/** Amounts are in `currency`'s minor units; an older backend leaves it out (naira). */
type LimitsDto = { currency?: string } & (
  | { status: "ok" }
  | { status: "near"; cap: "daily"; maxKobo: number; remainingKobo: number }
  | { status: "over"; cap: LimitCap; maxKobo: number; remainingKobo?: number }
)

/**
 * Checks a package in `currency` against that currency's caps before
 * checkout. An unknown package, or a backend that can't answer, counts as
 * "ok": placing the order checks again.
 */
export async function checkOrderLimits(session: Session, packageId: string, currency: Currency): Promise<LimitCheck> {
  const query = new URLSearchParams({ packageId, currency })
  const res = await backend<LimitsDto>(`/me/order-limits?${query}`, { token: session.token })
  if (!res.ok) return { status: "ok" }
  const d = res.data
  const money = (minor: number) => formatMoney(minor, toCurrency(d.currency ?? currency))
  if (d.status === "near") {
    if (!Number.isFinite(d.remainingKobo) || !Number.isFinite(d.maxKobo)) return { status: "ok" }
    return {
      status: "near",
      message: `After this order you'll have ${money(d.remainingKobo)} left of today's ${money(d.maxKobo)} limit.`,
    }
  }
  if (d.status === "over")
    return { status: "over", message: overLimitMessage(d.cap, toCurrency(d.currency ?? currency), d.maxKobo, d.remainingKobo ?? null) }
  return { status: "ok" }
}

export type BuyLimits = { check: LimitCheck; currency: Currency }

/**
 * Checks a package against the caps of every currency it can be bought in.
 * Each currency has its own caps, so the order is blocked only when all of
 * them are over. `currency` is the one checkout should start in: the
 * account's own while it's allowed, otherwise the first that is.
 */
export async function checkBuyLimits(
  session: Session,
  pkg: Pick<GamePackage, "id" | "priceKobo" | "pricePesewas">,
  country: Country
): Promise<BuyLimits> {
  const currencies = buyableCurrencies(pkg, country)
  const checks = await Promise.all(currencies.map((currency) => checkOrderLimits(session, pkg.id, currency)))
  const open = checks.findIndex((check) => check.status !== "over")
  if (open <= 0) return { check: checks[0], currency: currencies[0] }

  const other = currencies[open]
  const blocked = checks[0] as Extract<LimitCheck, { status: "over" }>
  return {
    check: { status: "near", message: `${blocked.message} You can still pay in ${CURRENCY_NAMES[other].toLowerCase()} on the next step.` },
    currency: other,
  }
}
