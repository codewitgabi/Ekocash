"use server"

import { refresh } from "next/cache"

import { requireStaff } from "@/lib/admin/session"
import {
  movePackage,
  saveContent as putContent,
  saveDeliverySettings as putDelivery,
  saveLimits as putLimits,
  savePackage,
  type LimitsInput,
  type SaveResult,
} from "@/lib/admin/settings"
import { formatMoney, formatUnits, type Currency } from "@/lib/money"
import type { PackageTag } from "@/lib/packages"

export type SettingsState = { error: string | null; field?: string; done: number }

/** The most any amount field takes, in minor units: ₦1,000,000 or GH₵1,000,000.00. */
const MAX_MINOR = 100_000_000
/** Naira per cedi the backend accepts. */
const RATE_MIN = 1
const RATE_MAX = 100_000
/** Game Naira in one package, and the highest low-float warning; the backend's limit. */
const MAX_UNITS = 5_000_000_000_000

class Invalid extends Error {
  constructor(
    message: string,
    readonly field: string
  ) {
    super(message)
  }
}

const str = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim()

/**
 * Drops thousands separators, but only where they group digits in threes:
 * "6,000.50" → "6000.50". A misplaced comma, like a decimal comma in "110,5",
 * is left in so the format check rejects it instead of reading 1105.
 */
const ungroup = (raw: string) => (/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(raw) ? raw.replace(/,/g, "") : raw)

const EXAMPLES: Record<Currency, string> = { NGN: "in naira, like 6,000 or 6,000.50", GHS: "in cedis, like 550 or 550.50" }

/** "₦12,500.50" → 1250050 kobo; with GHS, "GH₵550.50" → 55050 pesewas. Blank → null when optional. */
function money(formData: FormData, name: string, label: string, currency: Currency, optional: true): number | null
function money(formData: FormData, name: string, label: string, currency: Currency, optional?: false): number
function money(formData: FormData, name: string, label: string, currency: Currency, optional = false): number | null {
  const raw = ungroup(str(formData, name).replace(/GH₵|[₦₵\s]/g, ""))
  if (!raw) {
    if (optional) return null
    throw new Invalid(`Enter the ${label}.`, name)
  }
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) throw new Invalid(`Enter the ${label} ${EXAMPLES[currency]}.`, name)
  const minor = Math.round(Number(raw) * 100)
  if (minor <= 0) throw new Invalid(`The ${label} must be more than ${formatMoney(0, currency)}.`, name)
  if (minor > MAX_MINOR) throw new Invalid(`The ${label} can't be more than ${formatMoney(MAX_MINOR, currency)}.`, name)
  return minor
}

/**
 * Naira per cedi as typed, up to 4 decimals ("110.5"). Blank → null, which
 * turns cedi orders off. Rates never need a thousands separator, so any comma
 * is rejected: "110,5" is a decimal comma, not 1105.
 */
function rate(formData: FormData): string | null {
  const raw = str(formData, "ghsRate").replace(/[₦\s]/g, "")
  if (!raw) return null
  if (raw.includes(",")) throw new Invalid("Use a full stop for decimals in the cedi rate, like 110.5.", "ghsRate")
  if (!/^\d+(\.\d{1,4})?$/.test(raw)) throw new Invalid("Enter how many naira one cedi buys, like 110 or 110.5.", "ghsRate")
  if (Number(raw) < RATE_MIN || Number(raw) > RATE_MAX) {
    throw new Invalid(`The cedi rate must be between ${formatUnits(RATE_MIN)} and ${formatUnits(RATE_MAX)} naira.`, "ghsRate")
  }
  return raw
}

function whole(formData: FormData, name: string, label: string, max: number, optional = false): number | null {
  const raw = ungroup(str(formData, name).replace(/\s/g, ""))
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
  ghsRate: { form: "ghsRate", label: "cedi rate" },
  firstOrderMaxPesewas: { form: "firstOrderMaxGhs", label: "cedi first-order cap" },
  perOrderMaxPesewas: { form: "perOrderMaxGhs", label: "cedi per-order cap" },
  dailyMaxPesewas: { form: "dailyMaxGhs", label: "cedi daily cap" },
  reviewOverPesewas: { form: "reviewOverGhs", label: "cedi review threshold" },
  velocity: { form: "velocityOrders", label: "velocity rule" },
  timeoutSeconds: { form: "timeoutSeconds", label: "send timeout" },
  retryScheduleSeconds: { form: "retrySchedule", label: "retry schedule" },
  autoPauseAfterFailures: { form: "autoPauseAfterFailures", label: "auto-pause level" },
  refundAfterMinutes: { form: "refundAfterMinutes", label: "refund time" },
  lowFloatUnits: { form: "lowFloatUnits", label: "low-float warning level" },
  deliveryTimeText: { form: "deliveryTimeText", label: "delivery time text", max: 80 },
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

const TAGS: (PackageTag | "")[] = ["", "popular", "best-value"]

export async function savePackageAction(id: string | null, prev: SettingsState, formData: FormData) {
  return save(prev, async () => {
    const name = text(formData, "name", "name", 30)
    const units = whole(formData, "units", "Game Naira amount", MAX_UNITS)!
    const priceKobo = money(formData, "price", "price", "NGN")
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

export async function saveLimits(prev: SettingsState, formData: FormData) {
  return save(prev, async () => {
    const maxOrders = whole(formData, "velocityOrders", "number of orders", 1000, true)
    const perHours = whole(formData, "velocityHours", "number of hours", 168, true)
    if ((maxOrders === null) !== (perHours === null)) {
      throw new Invalid(
        "Fill in both the number of orders and the hours, or leave both blank.",
        maxOrders === null ? "velocityOrders" : "velocityHours"
      )
    }
    const limits: LimitsInput = {
      firstOrderMaxKobo: money(formData, "firstOrderMax", "first-order cap", "NGN", true),
      perOrderMaxKobo: money(formData, "perOrderMax", "per-order cap", "NGN", true),
      dailyMaxKobo: money(formData, "dailyMax", "daily cap", "NGN", true),
      reviewOverKobo: money(formData, "reviewOver", "review threshold", "NGN", true),
      ghsRate: rate(formData),
      firstOrderMaxPesewas: money(formData, "firstOrderMaxGhs", "cedi first-order cap", "GHS", true),
      perOrderMaxPesewas: money(formData, "perOrderMaxGhs", "cedi per-order cap", "GHS", true),
      dailyMaxPesewas: money(formData, "dailyMaxGhs", "cedi daily cap", "GHS", true),
      reviewOverPesewas: money(formData, "reviewOverGhs", "cedi review threshold", "GHS", true),
      velocity: maxOrders !== null && perHours !== null ? { maxOrders, perHours } : null,
    }
    checkCapOrder(limits.firstOrderMaxKobo, limits.perOrderMaxKobo, limits.dailyMaxKobo, "")
    checkCapOrder(limits.firstOrderMaxPesewas, limits.perOrderMaxPesewas, limits.dailyMaxPesewas, "Ghs")
    await sent(putLimits(limits))
  })
}

/** First order ≤ any order ≤ per day, among the caps that are set. `suffix` picks the form fields ("" or "Ghs"). */
function checkCapOrder(first: number | null, perOrder: number | null, daily: number | null, suffix: string) {
  if (first && perOrder && first > perOrder) {
    throw new Invalid("The first-order cap can't be higher than the per-order cap.", `firstOrderMax${suffix}`)
  }
  if (perOrder && daily && perOrder > daily) {
    throw new Invalid("The per-order cap can't be higher than the daily cap.", `perOrderMax${suffix}`)
  }
}

/** Like whole(), for a value the backend only takes within a range. */
function between(formData: FormData, name: string, label: string, min: number, max: number): number {
  const value = whole(formData, name, label, Number.MAX_SAFE_INTEGER)!
  if (value < min || value > max) throw new Invalid(`The ${label} must be between ${formatUnits(min)} and ${formatUnits(max)}.`, name)
  return value
}

const MAX_RETRY_WAIT = 3_600 // an hour, in seconds

/** "30, 120, 600" → [30, 120, 600] */
function retrySchedule(formData: FormData): number[] {
  const raw = str(formData, "retrySchedule")
  if (!raw) throw new Invalid("Enter at least one wait, in seconds.", "retrySchedule")
  const parts = raw.split(",").map((part) => part.trim())
  if (parts.some((part) => !/^\d+$/.test(part) || Number(part) <= 0)) {
    throw new Invalid("List the waits as whole numbers of seconds above 0, separated by commas, like 30, 120, 600.", "retrySchedule")
  }
  const waits = parts.map(Number)
  if (waits.some((wait) => wait > MAX_RETRY_WAIT))
    throw new Invalid(`Each wait can't be more than ${formatUnits(MAX_RETRY_WAIT)} seconds (an hour).`, "retrySchedule")
  return waits
}

export async function saveDelivery(prev: SettingsState, formData: FormData) {
  return save(prev, async () => {
    await sent(
      putDelivery({
        timeoutSeconds: between(formData, "timeoutSeconds", "send timeout", 60, 600),
        retryScheduleSeconds: retrySchedule(formData),
        autoPauseAfterFailures: whole(formData, "autoPauseAfterFailures", "auto-pause level", 100)!,
        refundAfterMinutes: between(formData, "refundAfterMinutes", "refund time", 5, 1_440),
        lowFloatUnits: whole(formData, "lowFloatUnits", "low-float warning level", MAX_UNITS, true),
        deliveryTimeText: text(formData, "deliveryTimeText", "delivery time text", 80),
      })
    )
  })
}

export async function saveContent(prev: SettingsState, formData: FormData) {
  return save(prev, async () => {
    const supportEmail = text(formData, "supportEmail", "support email", 120)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail))
      throw new Invalid("Enter a valid support email, like help@example.com.", "supportEmail")
    const cacNo = text(formData, "cacNo", "CAC number", 20).toUpperCase()
    if (!/^(RC|BN|IT)?\s?\d{4,10}$/.test(cacNo))
      throw new Invalid("Enter the CAC number as it appears on the certificate, like RC 1234567.", "cacNo")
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
