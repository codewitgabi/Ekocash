"use server"

import { refresh } from "next/cache"

import type { ConfirmActionState } from "@/components/admin/ConfirmActionDialog"
import { recordRefundDone, resolveDispute, type RefundsResult } from "@/lib/admin/refunds"
import { requireStaff } from "@/lib/admin/session"
import { normaliseOrderRef } from "@/lib/order-ref"
import { findOrder, type DisputeOutcome } from "@/lib/orders"

export type RefundFormState = { error: string | null; field?: string; done: number }

const OUTCOMES: DisputeOutcome[] = ["delivered", "refunded", "chargeback_lost"]

const ERRORS: Record<Exclude<RefundsResult, { ok: true }>["reason"], string> = {
  not_allowed: "That can't be done to this order now. Reload the page to see its latest status.",
  no_delivery: "This order was never delivered, so it can't be kept as delivered. Refund it instead.",
  too_many_files: "This order already has the most files allowed.",
}

async function withOrder(ref: string) {
  const staff = await requireStaff(["admin"])
  return { staff, order: findOrder(normaliseOrderRef(ref)) }
}

function done(prev: { done: number }, result: RefundsResult) {
  if (!result.ok) return { error: ERRORS[result.reason], done: prev.done }
  refresh()
  return { error: null, done: prev.done + 1 }
}

/** Closes a pending refund that was made in the Flutterwave dashboard. */
export async function recordRefundAction(ref: string, prev: RefundFormState, formData: FormData): Promise<RefundFormState> {
  const gatewayRef = String(formData.get("gatewayRef") ?? "").trim().slice(0, 64)
  if (!/^[A-Za-z0-9_-]{4,64}$/.test(gatewayRef)) {
    return { error: "Enter the refund ID from Flutterwave (letters, numbers, - and _).", field: "gatewayRef", done: prev.done }
  }
  const { staff, order } = await withOrder(ref)
  if (!order) return { error: ERRORS.not_allowed, done: prev.done }
  return done(prev, recordRefundDone(staff, order, gatewayRef))
}

export async function resolveDisputeAction(ref: string, prev: ConfirmActionState, formData: FormData): Promise<ConfirmActionState> {
  const result = String(formData.get("result") ?? "") as DisputeOutcome
  const note = String(formData.get("reason") ?? "").trim().slice(0, 300)
  if (!OUTCOMES.includes(result)) return { error: "Choose how it ended.", done: prev.done }
  if (!note) return { error: "Say what you found, for the record.", done: prev.done }
  const { staff, order } = await withOrder(ref)
  if (!order) return { error: ERRORS.not_allowed, done: prev.done }
  return done(prev, resolveDispute(staff, order, result, note))
}
