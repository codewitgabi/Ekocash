/**
 * Money and unit formatting. Amounts always arrive from the server in minor
 * units: kobo for naira, pesewas for cedis. An order's `…Kobo` fields are in
 * its own `currency`, whatever the name says. The browser only formats
 * amounts; it never computes a price, and never adds two currencies together.
 */

export type Currency = "NGN" | "GHS"
export type Country = "NG" | "GH"

/** The currency an account pays in unless it picks the other at checkout. */
export const COUNTRY_CURRENCY: Record<Country, Currency> = { NG: "NGN", GH: "GHS" }

export const CURRENCY_NAMES: Record<Currency, string> = { NGN: "Naira", GHS: "Cedis" }

export const COUNTRIES: { value: Country; label: string }[] = [
  { value: "NG", label: "Nigeria" },
  { value: "GH", label: "Ghana" },
]

/** The backend sends NGN or GHS; anything else (or nothing, from an older backend) is naira. */
export function toCurrency(value: unknown): Currency {
  return value === "GHS" ? "GHS" : "NGN"
}

export function toCountry(value: unknown): Country {
  return value === "GH" ? "GH" : "NG"
}

const nairaWhole = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  currencyDisplay: "narrowSymbol",
  maximumFractionDigits: 0,
})

const nairaWithKobo = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  currencyDisplay: "narrowSymbol",
  minimumFractionDigits: 2,
})

const twoDecimals = new Intl.NumberFormat("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const units = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 })

/** 1100000 → "₦11,000"; 1100050 → "₦11,000.50" */
export function formatKobo(kobo: number): string {
  const naira = kobo / 100
  return kobo % 100 === 0 ? nairaWhole.format(naira) : nairaWithKobo.format(naira)
}

/**
 * An amount in its currency, as the backend formats it: (600000, "NGN") →
 * "₦6,000"; (5500, "GHS") → "GH₵55.00", always with pesewas, as prices are
 * shown in Ghana. Other currencies (a payment Flutterwave took in the wrong
 * one) fall back to the browser's own format.
 */
export function formatMoney(minor: number, currency: string | null): string {
  // Unknown currency: the amount alone, rather than guess a symbol.
  if (!currency) return twoDecimals.format(minor / 100)
  if (currency === "NGN") return formatKobo(minor)
  if (currency === "GHS") return `GH₵${twoDecimals.format(minor / 100)}`
  try {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(minor / 100)
  } catch {
    return `${currency} ${(minor / 100).toFixed(2)}`
  }
}

/** 25000 → "25,000" */
export function formatUnits(value: number): string {
  return units.format(value)
}

const rateDigits = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 4 })

/** A naira-per-cedi rate as stored, to all 4 decimals it may carry: "110.1234" → "₦110.1234". */
export function formatRate(rate: string): string {
  const value = Number(rate)
  return Number.isFinite(value) ? `₦${rateDigits.format(value)}` : `₦${rate}`
}

/** From a billion up, shop pages shorten amounts: 1B, 5B, 100B, 1T. */
const SHORT_FROM = 1_000_000_000
const short = new Intl.NumberFormat("en-NG", { notation: "compact", maximumFractionDigits: 2 })
const SYMBOLS: Partial<Record<string, string>> = { NGN: "₦", GHS: "GH₵" }

/** 5_000_000_000 → "5B", 1_250_000_000_000 → "1.25T"; below a billion, the full number. */
export function formatUnitsShort(value: number): string {
  return value >= SHORT_FROM ? short.format(value) : formatUnits(value)
}

/** formatMoney, shortened from a billion naira or cedis: "₦1.5B", "GH₵13.64B". */
export function formatMoneyShort(minor: number, currency: string): string {
  const major = minor / 100
  const symbol = SYMBOLS[currency]
  return symbol && major >= SHORT_FROM ? `${symbol}${short.format(major)}` : formatMoney(minor, currency)
}
