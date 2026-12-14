"use server"

import { refresh } from "next/cache"

import type { ConfirmActionState } from "@/components/admin/ConfirmActionDialog"
import { closeDispute, recordRefund, type ActionResult } from "@/lib/admin/order-actions"
import type { DisputeOutcome } from "@/lib/admin/ops-types"
import { requireStaff } from "@/lib/admin/session"
import { normaliseOrderRef } from "@/lib/order-ref"

export type RefundFormState = { error: string | null; field?: string; done: number }

const OUTCOMES: DisputeOutcome[] = ["delivered", "refunded", "chargeback_lost"]

const ERRORS: Record<Exclude<ActionResult, { ok: true }>["reason"], string> = {
  not_allowed: "That can't be done to this order now. Reload the page to see its latest status.",
  not_found: "That order isn't available any more. Reload the page.",
  no_delivery: "This order was never delivered, so it can't be kept as delivered. Refund it instead.",
  invalid: "Check what you entered and try again.",
  unavailable: "That didn't go through. Try again in a moment.",
}

function done(prev: { done: number }, result: ActionResult) {
  if (!result.ok) return { error: ERRORS[result.reason], done: prev.done }
  refresh()
  return { error: null, done: prev.done + 1 }
}

/** Closes a pending refund that was made in the Flutterwave dashboard. */
export async function recordRefundAction(ref: string, prev: RefundFormState, formData: FormData): Promise<RefundFormState> {
  await requireStaff(["admin"])
  const gatewayRef = String(formData.get("gatewayRef") ?? "")
    .trim()
    .slice(0, 64)
  if (!/^[A-Za-z0-9_-]{4,64}$/.test(gatewayRef)) {
    return { error: "Enter the refund ID from Flutterwave (letters, numbers, - and _).", field: "gatewayRef", done: prev.done }
  }
  return done(prev, await recordRefund(normaliseOrderRef(ref), gatewayRef))
}

export async function resolveDisputeAction(ref: string, prev: ConfirmActionState, formData: FormData): Promise<ConfirmActionState> {
  await requireStaff(["admin"])
  const result = String(formData.get("result") ?? "") as DisputeOutcome
  const note = String(formData.get("reason") ?? "")
    .trim()
    .slice(0, 300)
  if (!OUTCOMES.includes(result)) return { error: "Choose how it ended.", done: prev.done }
  if (!note) return { error: "Say what you found, for the record.", done: prev.done }
  return done(prev, await closeDispute(normaliseOrderRef(ref), result, note))
}
