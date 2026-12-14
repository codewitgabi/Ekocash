"use server"

import { refresh } from "next/cache"

import { addFloatAccount, reconcile, recordTopUp } from "@/lib/admin/float"
import { FLOAT_LABEL_MAX, FLOAT_NOTE_MAX, FLOAT_REF_MAX, FLOAT_UNITS_MAX, TOPUP_SOURCES, type TopUpSource } from "@/lib/admin/float-types"
import { requireStaff } from "@/lib/admin/session"
import { formatUnits } from "@/lib/money"

export type FloatFormState = {
  error: string | null
  field?: string
  done: number
  /** What was entered, to put back in the form after an error. */
  values?: Record<string, string>
}

const UNAVAILABLE = "That didn't go through. Try again in a moment."

const text = (formData: FormData, name: string, max: number) =>
  String(formData.get(name) ?? "")
    .trim()
    .slice(0, max)

/** "25,000" → 25000. null if it isn't a whole number. */
function units(formData: FormData, name: string): number | null {
  const raw = String(formData.get(name) ?? "").replace(/[\s,]/g, "")
  return /^\d{1,12}$/.test(raw) ? Number(raw) : null
}

function fail(prev: FloatFormState, formData: FormData, error: string, field?: string): FloatFormState {
  const values = Object.fromEntries([...formData].flatMap(([k, v]) => (typeof v === "string" && !k.startsWith("$") ? [[k, v]] : [])))
  return { error, field, done: prev.done, values }
}

function ok(prev: FloatFormState): FloatFormState {
  refresh()
  return { error: null, done: prev.done + 1 }
}

export async function addAccount(prev: FloatFormState, formData: FormData): Promise<FloatFormState> {
  await requireStaff(["admin"])
  const label = text(formData, "label", FLOAT_LABEL_MAX)
  if (!label) return fail(prev, formData, "Name the account, like “Main account”.", "label")
  const result = await addFloatAccount(label)
  if (result === "duplicate") return fail(prev, formData, "There's already an account with that name.", "label")
  if (result === "unavailable") return fail(prev, formData, UNAVAILABLE)
  return ok(prev)
}

export async function topUp(prev: FloatFormState, formData: FormData): Promise<FloatFormState> {
  await requireStaff(["admin"])
  const amount = units(formData, "units")
  const source = String(formData.get("source") ?? "")
  const reference = text(formData, "reference", FLOAT_REF_MAX)

  if (amount === null || amount <= 0) return fail(prev, formData, "Enter how much Game Naira arrived, in whole numbers.", "units")
  if (amount > FLOAT_UNITS_MAX)
    return fail(prev, formData, `That's more than ${formatUnits(FLOAT_UNITS_MAX)}. Check for an extra zero.`, "units")
  if (!TOPUP_SOURCES.some((s) => s.value === source)) return fail(prev, formData, "Choose where it came from.", "source")
  if (!reference) return fail(prev, formData, "Add a reference, like the seller's receipt or transfer ID.", "reference")
  const costRaw = String(formData.get("cost") ?? "").replace(/[₦,\s]/g, "")
  if (costRaw && !/^\d+(\.\d{1,2})?$/.test(costRaw)) return fail(prev, formData, "Enter what it cost in naira, like 450,000.", "cost")
  const costKobo = costRaw ? Math.round(Number(costRaw) * 100) : null
  switch (await recordTopUp(String(formData.get("account") ?? ""), amount, source as TopUpSource, reference, costKobo)) {
    case "ok":
      return ok(prev)
    case "not_found":
      return fail(prev, formData, "That account doesn't exist any more. Reload the page.", "account")
    case "invalid":
      return fail(prev, formData, "Check the amount, reference and cost, then try again.")
    case "unavailable":
      return fail(prev, formData, UNAVAILABLE)
  }
}

export async function reconcileAccount(prev: FloatFormState, formData: FormData): Promise<FloatFormState> {
  await requireStaff(["admin"])
  const counted = units(formData, "counted")
  const expected = Number(formData.get("expected"))
  const reason = text(formData, "reason", FLOAT_NOTE_MAX)

  if (counted === null) return fail(prev, formData, "Enter the balance the game shows, in whole numbers.", "counted")
  if (counted > FLOAT_UNITS_MAX)
    return fail(prev, formData, `That's more than ${formatUnits(FLOAT_UNITS_MAX)}. Check for an extra zero.`, "counted")

  switch (await reconcile(String(formData.get("account") ?? ""), counted, expected, reason)) {
    case "ok":
      return ok(prev)
    case "not_found":
      return fail(prev, formData, "That account doesn't exist any more. Reload the page.")
    case "changed":
      refresh()
      return fail(
        prev,
        formData,
        "The balance changed while you were counting (an order was delivered or a top-up recorded). Check the game again."
      )
    case "reason_needed":
      return fail(prev, formData, "Explain the difference before adjusting.", "reason")
    case "unavailable":
      return fail(prev, formData, UNAVAILABLE)
  }
}
