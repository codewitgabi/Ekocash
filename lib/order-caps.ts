import { formatMoney, type Currency } from "@/lib/money"
import type { PublicLimits, SiteSettings } from "@/lib/settings"

/** The order caps as customers read them. Plain module: shared by server pages and the browser. */

export type CapName = "firstOrderMax" | "perOrderMax" | "dailyMax"

/** One cap in one currency's minor units. */
export function capIn(limits: PublicLimits, cap: CapName, currency: Currency): number | null {
  return currency === "GHS" ? limits[`${cap}Pesewas`] : limits[`${cap}Kobo`]
}

/** The currencies orders can be placed in right now. */
export function orderCurrencies(settings: Pick<SiteSettings, "ghsRate">): Currency[] {
  return settings.ghsRate ? ["NGN", "GHS"] : ["NGN"]
}

/**
 * A cap for customers to read: "₦100,000 or GH₵900.00". `scope` says which
 * orders it's for when only one of two currencies has it (" on naira
 * orders"), and is empty otherwise. null when there's no cap.
 */
export function capText(settings: Pick<SiteSettings, "limits" | "ghsRate">, cap: CapName): { amount: string; scope: string } | null {
  const currencies = orderCurrencies(settings)
  const set = currencies.flatMap((currency) => {
    const minor = capIn(settings.limits, cap, currency)
    return minor === null ? [] : [{ currency, text: formatMoney(minor, currency) }]
  })
  if (set.length === 0) return null
  const scope = set.length < currencies.length ? ` on ${set[0].currency === "GHS" ? "cedi" : "naira"} orders` : ""
  return { amount: set.map((s) => s.text).join(" or "), scope }
}
