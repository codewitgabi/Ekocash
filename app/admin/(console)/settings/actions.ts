"use server"

import { refresh, updateTag } from "next/cache"

import { recordAudit } from "@/lib/admin/audit"
import { requireStaff } from "@/lib/admin/session"
import { formatClockLabel } from "@/lib/dates"
import { formatKobo, formatUnits } from "@/lib/money"
import { movePackage, savePackage, type PackageTag } from "@/lib/packages"
import { changeSiteSettings, getSiteSettings, SETTINGS_TAG, type OrderLimits } from "@/lib/settings"

export type SettingsState = { error: string | null; field?: string; done: number }

const MAX_KOBO = 100_000_000 // ₦1,000,000
const MAX_UNITS = 10_000_000

class Invalid extends Error {
  constructor(
    message: string,
    readonly field: string
  ) {
    super(message)
  }
}

const str = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim()

/** "₦12,500.50" → 1250050 kobo. Blank → null when optional. */
function naira(formData: FormData, name: string, label: string, optional: true): number | null
function naira(formData: FormData, name: string, label: string, optional?: false): number
function naira(formData: FormData, name: string, label: string, optional = false): number | null {
  const raw = str(formData, name).replace(/[₦,\s]/g, "")
  if (!raw) {
    if (optional) return null
    throw new Invalid(`Enter the ${label}.`, name)
  }
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) throw new Invalid(`Enter the ${label} in naira, like 6,000 or 6,000.50.`, name)
  const kobo = Math.round(Number(raw) * 100)
  if (kobo <= 0) throw new Invalid(`The ${label} must be more than ₦0.`, name)
  if (kobo > MAX_KOBO) throw new Invalid(`The ${label} can't be more than ${formatKobo(MAX_KOBO)}.`, name)
  return kobo
}

function whole(formData: FormData, name: string, label: string, max: number, optional = false): number | null {
  const raw = str(formData, name).replace(/[,\s]/g, "")
  if (!raw) {
    if (optional) return null
    throw new Invalid(`Enter the ${label}.`, name)
  }
  if (!/^\d+$/.test(raw) || Number(raw) <= 0) throw new Invalid(`Enter the ${label} as a whole number above 0.`, name)
  if (Number(raw) > max) throw new Invalid(`The ${label} can't be more than ${formatUnits(max)}.`, name)
  return Number(raw)
}

function text(formData: FormData, name: string, label: string, max: number, optional = false): string {
  const value = str(formData, name)
  if (!value && !optional) throw new Invalid(`Enter the ${label}.`, name)
  if (value.length > max) throw new Invalid(`Keep the ${label} under ${max} characters.`, name)
  return value
}

type Change = { summary: string; detail?: Record<string, unknown> } | null

/** Validates, saves and records one section. Turns validation errors into form state. */
async function save(prev: SettingsState, run: (staff: Awaited<ReturnType<typeof requireStaff>>) => Promise<Change>): Promise<SettingsState> {
  const staff = await requireStaff(["admin"])
  try {
    const change = await run(staff)
    if (change) recordAudit({ actor: { id: staff.id, name: staff.name }, action: "settings.changed", ...change })
    refresh()
    return { error: null, done: prev.done + 1 }
  } catch (error) {
    if (error instanceof Invalid) return { error: error.message, field: error.field, done: prev.done }
    throw error
  }
}

/** "Limits: changed daily cap, review threshold" with each value before and after, or null if nothing changed. */
function changes(section: string, before: Record<string, unknown>, after: Record<string, unknown>, labels: Record<string, string>): Change {
  const changed = Object.keys(labels).filter((key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]))
  if (changed.length === 0) return null
  return {
    summary: `${section}: changed ${changed.map((key) => labels[key]).join(", ")}`,
    detail: Object.fromEntries(changed.map((key) => [key, { from: before[key] ?? null, to: after[key] ?? null }])),
  }
}

// ── Packages ────────────────────────────────────────────────────────────

const TAGS: (PackageTag | "")[] = ["", "popular", "best-value"]

export async function savePackageAction(id: string | null, prev: SettingsState, formData: FormData) {
  return save(prev, async () => {
    const name = text(formData, "name", "name", 30)
    const units = whole(formData, "units", "Game Naira amount", MAX_UNITS)!
    const priceKobo = naira(formData, "price", "price")
    const tag = str(formData, "tag") as PackageTag | ""
    if (!TAGS.includes(tag)) throw new Invalid("Choose a label from the list.", "tag")
    const active = formData.get("active") === "on"

    const result = savePackage(id, { name, units, priceKobo, tag: tag || null, active })
    if (result === "duplicate_name") throw new Invalid("Another package already has that name.", "name")
    if (result === "not_found") throw new Invalid("That package doesn't exist any more. Reload the page.", "name")
    return {
      summary: id
        ? `Packages: updated ${name} (${formatUnits(units)} for ${formatKobo(priceKobo)}${active ? "" : ", hidden"})`
        : `Packages: added ${name} (${formatUnits(units)} for ${formatKobo(priceKobo)})`,
      detail: { packageId: id, name, units, priceKobo, tag: tag || null, active },
    }
  })
}

export async function movePackageAction(id: string, direction: "up" | "down") {
  await requireStaff(["admin"])
  if (movePackage(id, direction)) refresh()
}

// ── Limits ──────────────────────────────────────────────────────────────

export async function saveLimits(prev: SettingsState, formData: FormData) {
  return save(prev, async () => {
    const maxOrders = whole(formData, "velocityOrders", "number of orders", 1000, true)
    const perHours = whole(formData, "velocityHours", "number of hours", 168, true)
    if ((maxOrders === null) !== (perHours === null)) {
      throw new Invalid("Fill in both the number of orders and the hours, or leave both blank.", maxOrders === null ? "velocityOrders" : "velocityHours")
    }
    const limits: OrderLimits = {
      firstOrderMaxKobo: naira(formData, "firstOrderMax", "first-order cap", true),
      perOrderMaxKobo: naira(formData, "perOrderMax", "per-order cap", true),
      dailyMaxKobo: naira(formData, "dailyMax", "daily cap", true),
      reviewOverKobo: naira(formData, "reviewOver", "review threshold", true),
      velocity: maxOrders !== null && perHours !== null ? { maxOrders, perHours } : null,
    }
    if (limits.firstOrderMaxKobo && limits.perOrderMaxKobo && limits.firstOrderMaxKobo > limits.perOrderMaxKobo) {
      throw new Invalid("The first-order cap can't be higher than the per-order cap.", "firstOrderMax")
    }
    if (limits.perOrderMaxKobo && limits.dailyMaxKobo && limits.perOrderMaxKobo > limits.dailyMaxKobo) {
      throw new Invalid("The per-order cap can't be higher than the daily cap.", "perOrderMax")
    }

    const before = (await getSiteSettings()).limits
    changeSiteSettings({ limits })
    updateTag(SETTINGS_TAG)
    return changes("Limits", before, limits, {
      firstOrderMaxKobo: "first-order cap",
      perOrderMaxKobo: "per-order cap",
      dailyMaxKobo: "daily cap",
      reviewOverKobo: "review threshold",
      velocity: "velocity rule",
    })
  })
}

// ── Operations ──────────────────────────────────────────────────────────

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/

export async function saveOperations(prev: SettingsState, formData: FormData) {
  return save(prev, async () => {
    const opensAt = str(formData, "opensAt")
    const closesAt = str(formData, "closesAt")
    if (!HHMM.test(opensAt)) throw new Invalid("Enter the opening time.", "opensAt")
    if (!HHMM.test(closesAt)) throw new Invalid("Enter the closing time.", "closesAt")
    if (closesAt <= opensAt) throw new Invalid("Closing time must be later than opening time on the same day.", "closesAt")

    const after = {
      opensAt,
      closesAt,
      hoursLabel: `${formatClockLabel(opensAt)} – ${formatClockLabel(closesAt)} daily`,
      lowFloatUnits: whole(formData, "lowFloatUnits", "low-float warning level", MAX_UNITS * 10)!,
      deliveryPromise: text(formData, "deliveryPromise", "delivery promise", 200),
    }
    const before = await getSiteSettings()
    changeSiteSettings(after)
    updateTag(SETTINGS_TAG)
    return changes("Operations", before, after, {
      opensAt: "opening time",
      closesAt: "closing time",
      lowFloatUnits: "low-float warning",
      deliveryPromise: "delivery promise",
    })
  })
}

// ── Content ─────────────────────────────────────────────────────────────

export async function saveContent(prev: SettingsState, formData: FormData) {
  return save(prev, async () => {
    const supportEmail = text(formData, "supportEmail", "support email", 120)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) throw new Invalid("Enter a valid support email, like help@example.com.", "supportEmail")
    const cacNo = text(formData, "cacNo", "CAC number", 20).toUpperCase()
    if (!/^(RC|BN|IT)?\s?\d{4,10}$/.test(cacNo)) throw new Invalid("Enter the CAC number as it appears on the certificate, like RC 1234567.", "cacNo")

    const notice = text(formData, "notice", "banner message", 160, true)
    const after = {
      registeredName: text(formData, "registeredName", "registered business name", 120),
      cacNo,
      supportEmail,
      supportReplyTime: text(formData, "supportReplyTime", "reply time", 80),
      notice: notice || null,
    }
    const before = await getSiteSettings()
    changeSiteSettings(after)
    updateTag(SETTINGS_TAG)
    return changes("Content", before, after, {
      registeredName: "registered name",
      cacNo: "CAC number",
      supportEmail: "support email",
      supportReplyTime: "reply time",
      notice: "banner message",
    })
  })
}
