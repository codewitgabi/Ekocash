"use server"

import { refresh } from "next/cache"

import { REASON_MAX, NOTE_MAX, addNote, approveOrder, markDisputed, requeueOrder, startRefund } from "@/lib/admin/order-actions"
import { canSeeOrder } from "@/lib/admin/orders"
import { requireStaff } from "@/lib/admin/session"
import { normaliseOrderRef } from "@/lib/order-ref"
import { findOrder } from "@/lib/orders"

export type OrderActionState = { error: string | null; done: number }

const NOT_ALLOWED = "That can't be done to this order now. Reload the page to see its latest status."

async function withOrder(ref: string) {
  const staff = await requireStaff(["admin", "operator"])
  const order = findOrder(normaliseOrderRef(ref))
  return order && canSeeOrder(staff, order) ? { staff, order } : null
}

function text(formData: FormData, name: string, max: number) {
  return String(formData.get(name) ?? "").trim().replace(/\s+\n/g, "\n").slice(0, max)
}

function finish(prev: OrderActionState, ok: boolean): OrderActionState {
  if (!ok) return { error: NOT_ALLOWED, done: prev.done }
  refresh()
  return { error: null, done: prev.done + 1 }
}

/** Order actions shared by the order page and the review page. */

export async function approve(ref: string, prev: OrderActionState): Promise<OrderActionState> {
  const found = await withOrder(ref)
  return finish(prev, !!found && approveOrder(found.staff, found.order))
}

export async function requeue(ref: string, prev: OrderActionState): Promise<OrderActionState> {
  const found = await withOrder(ref)
  return finish(prev, !!found && requeueOrder(found.staff, found.order))
}

export async function refund(ref: string, prev: OrderActionState, formData: FormData): Promise<OrderActionState> {
  const reason = text(formData, "reason", REASON_MAX)
  if (!reason) return { error: "Say why you're refunding.", done: prev.done }
  const found = await withOrder(ref)
  return finish(prev, !!found && startRefund(found.staff, found.order, reason))
}

export async function dispute(ref: string, prev: OrderActionState, formData: FormData): Promise<OrderActionState> {
  const reason = text(formData, "reason", REASON_MAX)
  if (!reason) return { error: "Say what the customer is disputing.", done: prev.done }
  const found = await withOrder(ref)
  return finish(prev, !!found && markDisputed(found.staff, found.order, reason))
}

export async function note(ref: string, prev: OrderActionState, formData: FormData): Promise<OrderActionState> {
  const body = text(formData, "note", NOTE_MAX)
  if (!body) return { error: "Write the note first.", done: prev.done }
  const found = await withOrder(ref)
  return finish(prev, !!found && addNote(found.staff, found.order, body))
}
