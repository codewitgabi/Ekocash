import { cacheLife, cacheTag } from "next/cache"

import { backend } from "@/lib/backend"

/**
 * Game cash packages. The shop reads them from the backend (GET /packages,
 * see ORDERS_API_HANDOFF.md); prices are in kobo. Admins edit them through
 * lib/admin/settings.ts; each save clears the cached list.
 */

export type PackageTag = "popular" | "best-value"

export type GamePackage = {
  id: string
  name: string
  units: number
  priceKobo: number
  tag: PackageTag | null
  /** Can be bought right now (active, and the float can cover it). */
  available: boolean
}

/** A package as admins edit it. List order is display order. */
export type StoredPackage = Omit<GamePackage, "available"> & {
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
  return res.data.packages
}

/** One active package by id, or null if there's no such package. */
export async function getPackage(id: string): Promise<GamePackage | null> {
  return (await getPackages()).find((pkg) => pkg.id === id) ?? null
}

/** Price per 1,000 Game Naira, in kobo, for comparing packages. */
export function koboPerThousand(pkg: Pick<GamePackage, "priceKobo" | "units">): number {
  return Math.round((pkg.priceKobo * 1000) / pkg.units)
}
