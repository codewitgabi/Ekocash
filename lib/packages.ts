import { cacheLife, cacheTag, updateTag } from "next/cache"

import { backend } from "@/lib/backend"

/**
 * Game cash packages. The shop reads them from the backend (GET /packages,
 * see ORDERS_API_HANDOFF.md); prices are in kobo. The admin editing below
 * still works on a local list until the settings API exists, so edits made
 * in Settings don't reach the shop yet.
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

const FIXTURE: StoredPackage[] = [
  { id: "regular", name: "Regular", units: 25_000, priceKobo: 600_000, tag: "popular", active: true },
  { id: "big", name: "Big", units: 50_000, priceKobo: 1_100_000, tag: "best-value", active: true },
  { id: "starter", name: "Starter", units: 10_000, priceKobo: 250_000, tag: null, active: true },
  { id: "mega", name: "Mega", units: 100_000, priceKobo: 2_150_000, tag: null, active: true },
]

const store: StoredPackage[] = ((globalThis as { __ekPackages?: StoredPackage[] }).__ekPackages ??= FIXTURE.map((p) => ({ ...p })))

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

// ── Admin (server actions only) ─────────────────────────────────────────

/** Every package, active or not, in display order. */
export function storedPackages(): StoredPackage[] {
  return store.map((pkg) => ({ ...pkg }))
}

/** "Mega Pack!" → "mega-pack", made unique. Ids are in buy links, so they never change. */
function newId(name: string): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "package"
  let id = base
  for (let n = 2; store.some((pkg) => pkg.id === id); n++) id = `${base}-${n}`
  return id
}

export type PackageInput = Omit<StoredPackage, "id">

/**
 * Adds (no id) or updates a package. A tag moves to this package from any
 * other, so only one is "Popular" and one "Best value". Orders already
 * placed keep the price they were placed at.
 */
export function savePackage(id: string | null, input: PackageInput): "ok" | "not_found" | "duplicate_name" {
  if (store.some((pkg) => pkg.id !== id && pkg.name.toLowerCase() === input.name.toLowerCase())) return "duplicate_name"
  if (input.tag) for (const pkg of store) if (pkg.id !== id && pkg.tag === input.tag) pkg.tag = null

  if (id === null) {
    store.push({ id: newId(input.name), ...input })
  } else {
    const pkg = store.find((p) => p.id === id)
    if (!pkg) return "not_found"
    Object.assign(pkg, input)
  }
  updateTag(PACKAGES_TAG)
  return "ok"
}

/** Moves a package one place up or down the shop. */
export function movePackage(id: string, direction: "up" | "down"): boolean {
  const from = store.findIndex((pkg) => pkg.id === id)
  const to = direction === "up" ? from - 1 : from + 1
  if (from === -1 || to < 0 || to >= store.length) return false
  ;[store[from], store[to]] = [store[to], store[from]]
  updateTag(PACKAGES_TAG)
  return true
}
