"use server"

import { refresh } from "next/cache"

import { resolveDelivery, type ResolveInput, type ResolveResult } from "@/lib/admin/delivery"
import { RESOLVE_NOTE_MAX, TX_REF_MAX } from "@/lib/admin/delivery-types"
import { refundText, type AdminOrder } from "@/lib/admin/ops-types"
import { getAdminOrder } from "@/lib/admin/orders"
import { requireStaff } from "@/lib/admin/session"
import { normaliseOrderRef } from "@/lib/order-ref"

/** What the row drawer shows: only the delivery side of the order. */
export type DeliveryDetail = Pick<AdminOrder, "ref" | "status" | "username" | "units" | "delivery" | "deliveryProblem" | "actions"> & {
  /** What a refund would send back, formatted in the order's currency. */
  refundText: string
}

/** Admin only. The order's delivery history for the drawer, or null if it couldn't be loaded. */
export async function loadDeliveryDetail(ref: string): Promise<DeliveryDetail | null> {
  await requireStaff(["admin"])
  try {
    const order = await getAdminOrder(normaliseOrderRef(ref))
    return {
      ref: order.ref,
      status: order.status,
      username: order.username,
      units: order.units,
      delivery: order.delivery,
      deliveryProblem: order.deliveryProblem,
      actions: order.actions,
      refundText: refundText(order),
    }
  } catch {
    // A missing order or a backend blip: the drawer says so and offers the full order page.
    return null
  }
}

export type ResolveChoice = { result: "sent"; txRef: string } | { result: "not_sent"; note: string }

const MESSAGES: Record<Exclude<ResolveResult, { ok: true }>["reason"], string> = {
  invalid: "Check what you entered and try again.",
  not_unconfirmed: "Someone already decided on this delivery.",
  unavailable: "That didn't go through. Try again in a moment.",
}

/** Admin only. Records whether an unconfirmed send arrived; the backend writes it to the audit log. */
export async function resolveUnconfirmed(ref: string, choice: ResolveChoice): Promise<{ error: string | null }> {
  await requireStaff(["admin"])
  let input: ResolveInput
  if (choice.result === "sent") {
    const txRef = choice.txRef.trim()
    if (!txRef) return { error: "Enter the in-game transaction reference." }
    if (txRef.length > TX_REF_MAX) return { error: `The reference can't be longer than ${TX_REF_MAX} characters.` }
    input = { result: "sent", txRef }
  } else {
    const note = choice.note.trim()
    if (note.length > RESOLVE_NOTE_MAX) return { error: `Keep the note under ${RESOLVE_NOTE_MAX} characters.` }
    input = { result: "not_sent", note: note || null }
  }

  const result = await resolveDelivery(normaliseOrderRef(ref), input)
  // Refresh either way: on "not_unconfirmed" the row has already moved on.
  refresh()
  return { error: result.ok ? null : MESSAGES[result.reason] }
}
