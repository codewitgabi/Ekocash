"use server"

import { refresh } from "next/cache"

import {
  REASON_MAX,
  NOTE_MAX,
  addNote,
  approveOrder,
  markDisputed,
  retryHeldOrder,
  startRefund,
  type ActionResult,
} from "@/lib/admin/order-actions"
import { requireStaff } from "@/lib/admin/session"
import { normaliseOrderRef } from "@/lib/order-ref"

export type OrderActionState = { error: string | null; done: number }

const MESSAGES: Record<Exclude<ActionResult, { ok: true }>["reason"], string> = {
  not_allowed: "That can't be done to this order now. Reload the page to see its latest status.",
  not_found: "That order isn't available any more. Reload the page.",
  no_delivery: "This order was never delivered.",
  invalid: "Check what you entered and try again.",
  unavailable: "That didn't go through. Try again in a moment.",
}

function text(formData: FormData, name: string, max: number) {
  return String(formData.get(name) ?? "")
    .trim()
    .replace(/\s+\n/g, "\n")
    .slice(0, max)
}

function finish(prev: OrderActionState, result: ActionResult): OrderActionState {
  if (!result.ok) return { error: MESSAGES[result.reason], done: prev.done }
  refresh()
  return { error: null, done: prev.done + 1 }
}

/** Order actions shared by the order, review and deliveries pages. The backend checks roles and statuses. */

export async function approve(ref: string, prev: OrderActionState): Promise<OrderActionState> {
  await requireStaff(["admin"])
  return finish(prev, await approveOrder(normaliseOrderRef(ref)))
}

export async function retryDelivery(ref: string, prev: OrderActionState): Promise<OrderActionState> {
  await requireStaff(["admin"])
  const result = await retryHeldOrder(normaliseOrderRef(ref))
  if (!result.ok && result.reason === "not_allowed") {
    // The order has moved on: show where it is now behind the message.
    refresh()
    return { error: "This order isn't on hold any more. Someone may have already dealt with it.", done: prev.done }
  }
  return finish(prev, result)
}

export async function refund(ref: string, prev: OrderActionState, formData: FormData): Promise<OrderActionState> {
  await requireStaff(["admin"])
  const reason = text(formData, "reason", REASON_MAX)
  if (!reason) return { error: "Say why you're refunding.", done: prev.done }
  return finish(prev, await startRefund(normaliseOrderRef(ref), reason))
}

export async function dispute(ref: string, prev: OrderActionState, formData: FormData): Promise<OrderActionState> {
  await requireStaff(["admin"])
  const reason = text(formData, "reason", REASON_MAX)
  if (!reason) return { error: "Say what the customer is disputing.", done: prev.done }
  return finish(prev, await markDisputed(normaliseOrderRef(ref), reason))
}

export async function note(ref: string, prev: OrderActionState, formData: FormData): Promise<OrderActionState> {
  await requireStaff(["admin"])
  const body = text(formData, "note", NOTE_MAX)
  if (!body) return { error: "Write the note first.", done: prev.done }
  return finish(prev, await addNote(normaliseOrderRef(ref), body))
}
