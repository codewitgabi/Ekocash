import { cacheTag } from "next/cache"

import { PACKAGES_TAG, largestAvailable } from "@/lib/admin/float"

/**
 * Game cash packages (GET /packages).
 *
 * Fixture data until the packages API is connected.
 * Replace the body of getPackages() with the API call. Prices are in kobo.
 */

export type PackageTag = "popular" | "best-value"

export type GamePackage = {
  id: string
  name: string
  units: number
  priceKobo: number
  tag: PackageTag | null
  available: boolean
}

const FIXTURE: GamePackage[] = [
  { id: "regular", name: "Regular", units: 25_000, priceKobo: 600_000, tag: "popular", available: true },
  { id: "big", name: "Big", units: 50_000, priceKobo: 1_100_000, tag: "best-value", available: true },
  { id: "starter", name: "Starter", units: 10_000, priceKobo: 250_000, tag: null, available: true },
  { id: "mega", name: "Mega", units: 100_000, priceKobo: 2_150_000, tag: null, available: false },
]

/** All active packages, most popular first. Sold out when no float account can cover one. */
export async function getPackages(): Promise<GamePackage[]> {
  "use cache"
  cacheTag(PACKAGES_TAG)
  const stock = largestAvailable()
  return FIXTURE.map((pkg) => ({ ...pkg, available: pkg.available && (stock === null || pkg.units <= stock) }))
}

/** One package by id, or null if there's no such package. */
export async function getPackage(id: string): Promise<GamePackage | null> {
  return (await getPackages()).find((pkg) => pkg.id === id) ?? null
}

/** Price per 1,000 Game Naira, in kobo, for comparing packages. */
export function koboPerThousand(pkg: Pick<GamePackage, "priceKobo" | "units">): number {
  return Math.round((pkg.priceKobo * 1000) / pkg.units)
}
