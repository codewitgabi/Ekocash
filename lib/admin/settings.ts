import "server-only"

import { updateTag } from "next/cache"

import { staffAction, staffData } from "@/lib/admin/api"
import { PACKAGES_TAG, type PackageTag, type StoredPackage } from "@/lib/packages"
import { SETTINGS_TAG, withPlaceholders, type OrderLimits, type SettingsDto, type SiteSettings } from "@/lib/settings"

/**
 * The console's Settings page, against the backend. The backend checks every
 * rule again and writes the audit entries. Each save clears the shop's cached
 * settings or packages, so changes show at once.
 */

/** How the automatic delivery system behaves. */
export type DeliverySettings = {
  /** How long one send may take before it counts as unconfirmed. */
  timeoutSeconds: number
  /** Sends per order before it is refunded. */
  maxAttempts: number
  /** Wait before each retry, in seconds; one entry per retry. */
  retryScheduleSeconds: number[]
  /** Delivery pauses itself after this many failures in a row. */
  autoPauseAfterFailures: number
  /** A paid order still undelivered after this long is refunded. */
  refundAfterMinutes: number
  /** A float account under this many units shows as low and alerts admins. */
  lowFloatUnits: number
  /** Shown on the site; mirrors SiteSettings.deliveryTimeText. */
  deliveryTimeText: string
}

export type AdminSettings = Omit<SiteSettings, "limits"> & {
  limits: OrderLimits
  /** null until the delivery settings have been saved once. */
  delivery: DeliverySettings | null
}

type AdminSettingsDto = Omit<SettingsDto, "limits"> & { limits: OrderLimits; delivery?: DeliverySettings | null }

export async function getAdminSettings(): Promise<AdminSettings> {
  const dto = await staffData<AdminSettingsDto>("/admin/settings")
  return { ...withPlaceholders(dto), delivery: dto.delivery ?? null }
}

/** A save's outcome. `fields` maps the backend's field names to its codes (required, invalid, too_long…). */
export type SaveResult =
  | { ok: true }
  | { ok: false; reason: "invalid"; fields: Record<string, string> }
  | { ok: false; reason: "duplicate_name" | "not_found" | "cannot_move" | "unavailable" }

async function save(path: string, method: "PUT" | "POST" | "PATCH", body: unknown, tag: string): Promise<SaveResult> {
  const res = await staffAction(path, { method, body })
  if (res.ok) {
    updateTag(tag)
    return { ok: true }
  }
  if (res.error === "validation_failed") return { ok: false, reason: "invalid", fields: (res.fields ?? {}) as Record<string, string> }
  if (res.error === "duplicate_name" || res.error === "not_found" || res.error === "cannot_move") return { ok: false, reason: res.error }
  return { ok: false, reason: "unavailable" }
}

export const saveLimits = (limits: OrderLimits) => save("/admin/settings/limits", "PUT", limits, SETTINGS_TAG)

export const saveDeliverySettings = (input: DeliverySettings) => save("/admin/settings/delivery", "PUT", input, SETTINGS_TAG)

export const saveContent = (input: {
  registeredName: string
  cacNo: string
  supportEmail: string
  supportReplyTime: string
  notice: string | null
}) => save("/admin/settings/content", "PUT", input, SETTINGS_TAG)

/** Every package, hidden ones included, in display order. */
export async function getAdminPackages(): Promise<StoredPackage[]> {
  return (await staffData<{ packages: StoredPackage[] }>("/admin/packages")).packages
}

export type PackageInput = { name: string; units: number; priceKobo: number; tag: PackageTag | null; active: boolean }

/** Adds (no id) or updates a package. A tag moves to it from any other package. */
export function savePackage(id: string | null, input: PackageInput): Promise<SaveResult> {
  return id
    ? save(`/admin/packages/${encodeURIComponent(id)}`, "PATCH", input, PACKAGES_TAG)
    : save("/admin/packages", "POST", input, PACKAGES_TAG)
}

export const movePackage = (id: string, direction: "up" | "down") =>
  save(`/admin/packages/${encodeURIComponent(id)}/move`, "POST", { direction }, PACKAGES_TAG)
