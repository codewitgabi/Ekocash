import { cacheLife, cacheTag } from "next/cache"

import { backend } from "@/lib/backend"
import type { Country, Currency } from "@/lib/money"

/**
 * Game cash packages. The shop reads them from the backend (GET /packages);
 * prices are in kobo, with the cedi price in pesewas while cedi orders are on. Admins edit them through lib/admin/settings.ts; each
 * save clears the cached list.
 */

export type PackageTag = "popular" | "best-value"

export type GamePackage = {
  id: string
  name: string
  units: number
  priceKobo: number
  /** The cedi price at today's rate, rounded up to 50 pesewas; null while cedi orders are off. */
  pricePesewas: number | null
  tag: PackageTag | null
  /** Can be bought right now (active, and the float can cover it). */
  available: boolean
}

/** A package as admins edit it. List order is display order. */
export type StoredPackage = Omit<GamePackage, "available" | "pricePesewas"> & {
  /** Inactive packages are hidden from the shop and can't be bought. */
  active: boolean
}

/** Cache tag for the shop's package list; updateTag() it when availability or packages change. */
export const PACKAGES_TAG = "packages"

/**
 * Active packages in display order, with "Sold out" from the backend's float.
 * Cached for a minute; placing an order re-checks price and availability, so
 * a stale list can't oversell. If the backend can't be reached the list is
 * empty for 30 seconds, so login and the shop still load (and a build
 * doesn't need the backend).
 */
export async function getPackages(): Promise<GamePackage[]> {
  "use cache"
  cacheTag(PACKAGES_TAG)
  const res = await backend<{ packages: GamePackage[] }>("/packages", { anonymous: true })
  if (!res.ok) {
    console.error(`[packages] couldn't load packages (${res.error})`)
    // Short enough to retry soon, long enough to stay in prerendered pages.
    cacheLife({ stale: 300, revalidate: 30, expire: 300 })
    return []
  }
  cacheLife("minutes")
  return res.data.packages.map((pkg) => ({ ...pkg, pricePesewas: pkg.pricePesewas ?? null }))
}

/** One active package by id, or null if there's no such package. */
export async function getPackage(id: string): Promise<GamePackage | null> {
  return (await getPackages()).find((pkg) => pkg.id === id) ?? null
}

/** The package's price in `currency`, or null when it can't be bought in it right now. */
export function packagePrice(pkg: Pick<GamePackage, "priceKobo" | "pricePesewas">, currency: Currency): number | null {
  return currency === "GHS" ? pkg.pricePesewas : pkg.priceKobo
}

/** What the package costs an account from `country`: in its currency while that's on sale, otherwise in naira. */
export function priceFor(pkg: Pick<GamePackage, "priceKobo" | "pricePesewas">, country: Country): { amount: number; currency: Currency } {
  return country === "GH" && pkg.pricePesewas !== null
    ? { amount: pkg.pricePesewas, currency: "GHS" }
    : { amount: pkg.priceKobo, currency: "NGN" }
}

/** The currencies the package can be bought in right now, the account's own first. */
export function buyableCurrencies(pkg: Pick<GamePackage, "priceKobo" | "pricePesewas">, country: Country): Currency[] {
  const own = priceFor(pkg, country).currency
  const all: Currency[] = ["NGN", "GHS"]
  return [own, ...all.filter((currency) => currency !== own && packagePrice(pkg, currency) !== null)]
}

/** Price per 1,000 Game Naira, in kobo, for comparing packages. */
export function koboPerThousand(pkg: Pick<GamePackage, "priceKobo" | "units">): number {
  return Math.round((pkg.priceKobo * 1000) / pkg.units)
}
