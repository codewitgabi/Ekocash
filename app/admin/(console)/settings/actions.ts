"use server"

import { refresh } from "next/cache"

import { requireStaff } from "@/lib/admin/session"
import { movePackage, saveContent as putContent, saveLimits as putLimits, saveOperations as putOperations, savePackage, type SaveResult } from "@/lib/admin/settings"
import { formatKobo, formatUnits } from "@/lib/money"
import type { PackageTag } from "@/lib/packages"
import type { OrderLimits } from "@/lib/settings"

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

/** How each backend field is named in the form, and what to call it in a message. */
const FIELDS: Record<string, { form: string; label: string; max?: number }> = {
  name: { form: "name", label: "name", max: 30 },
  units: { form: "units", label: "Game Naira amount" },
  priceKobo: { form: "price", label: "price" },
  tag: { form: "tag", label: "label" },
  active: { form: "active", label: "show in the shop" },
  firstOrderMaxKobo: { form: "firstOrderMax", label: "first-order cap" },
  perOrderMaxKobo: { form: "perOrderMax", label: "per-order cap" },
  dailyMaxKobo: { form: "dailyMax", label: "daily cap" },
  reviewOverKobo: { form: "reviewOver", label: "review threshold" },
  velocity: { form: "velocityOrders", label: "velocity rule" },
  opensAt: { form: "opensAt", label: "opening time" },
  closesAt: { form: "closesAt", label: "closing time" },
  lowFloatUnits: { form: "lowFloatUnits", label: "low-float warning level" },
  deliveryPromise: { form: "deliveryPromise", label: "delivery promise", max: 200 },
  registeredName: { form: "registeredName", label: "registered business name", max: 120 },
  cacNo: { form: "cacNo", label: "CAC number", max: 20 },
  supportEmail: { form: "supportEmail", label: "support email", max: 120 },
  supportReplyTime: { form: "supportReplyTime", label: "reply time", max: 80 },
  notice: { form: "notice", label: "banner message", max: 160 },
}

const SPECIAL: Record<string, string> = {
  above_per_order: "The first-order cap can't be higher than the per-order cap.",
  above_daily: "The per-order cap can't be higher than the daily cap.",
  incomplete: "Fill in both the number of orders and the hours, or leave both blank.",
  before_opening: "Closing time must be later than opening time on the same day.",
}

/** The backend's first refusal, as a message on the right field. */
function refusal(result: Exclude<SaveResult, { ok: true }>): Invalid {
  switch (result.reason) {
    case "duplicate_name":
      return new Invalid("Another package already has that name.", "name")
    case "not_found":
      return new Invalid("That package doesn't exist any more. Reload the page.", "name")
    case "cannot_move":
      return new Invalid("It can't move any further.", "name")
    case "unavailable":
      return new Invalid("That didn't save. Try again in a moment.", "")
    case "invalid": {
      const [key, code] = Object.entries(result.fields)[0] ?? ["", "invalid"]
      const field = FIELDS[key] ?? { form: key, label: "value" }
      const message =
        SPECIAL[code] ??
        (code === "required"
          ? `Enter the ${field.label}.`
          : code === "too_long"
            ? field.max
              ? `Keep the ${field.label} under ${field.max} characters.`
              : `Shorten the ${field.label}.`
            : code === "out_of_range"
              ? `The ${field.label} is outside the allowed range.`
              : `Check the ${field.label}.`)
      return new Invalid(message, field.form)
    }
  }
}

/** Saves to the backend; a refusal becomes a field error. */
async function sent(result: Promise<SaveResult>): Promise<void> {
  const r = await result
  if (!r.ok) throw refusal(r)
}

/** Validates, saves, and turns any refusal into form state. The backend records the change. */
async function save(prev: SettingsState, run: () => Promise<void>): Promise<SettingsState> {
  await requireStaff(["admin"])
  try {
    await run()
    refresh()
    return { error: null, done: prev.done + 1 }
  } catch (error) {
    if (error instanceof Invalid) return { error: error.message, field: error.field || undefined, done: prev.done }
    throw error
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
    await sent(savePackage(id, { name, units, priceKobo, tag: tag || null, active }))
  })
}

/** Moves a package one place; the message to show if it didn't move. */
export async function movePackageAction(id: string, direction: "up" | "down"): Promise<string | null> {
  await requireStaff(["admin"])
  const result = await movePackage(id, direction)
  refresh()
  if (result.ok) return null
  if (result.reason === "not_found") return "That package doesn't exist any more. The list has been updated."
  if (result.reason === "cannot_move") return null
  return "It didn't move. Try again in a moment."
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
    await sent(putLimits(limits))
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
    await sent(
      putOperations({
        opensAt,
        closesAt,
        lowFloatUnits: whole(formData, "lowFloatUnits", "low-float warning level", MAX_UNITS * 10)!,
        deliveryPromise: text(formData, "deliveryPromise", "delivery promise", 200),
      })
    )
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
    await sent(
      putContent({
        registeredName: text(formData, "registeredName", "registered business name", 120),
        cacNo,
        supportEmail,
        supportReplyTime: text(formData, "supportReplyTime", "reply time", 80),
        notice: notice || null,
      })
    )
  })
}
