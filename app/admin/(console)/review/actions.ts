"use server"

import { refresh } from "next/cache"

import { addBlockEntry, BLOCK_FIELDS, type BlockField } from "@/lib/admin/blocklist"
import { REASON_MAX } from "@/lib/admin/order-actions"
import { requireStaff } from "@/lib/admin/session"
import { normaliseOrderRef } from "@/lib/order-ref"
import { findOrder } from "@/lib/orders"

export type WatchState = { error: string | null; field?: "fields" | "reason"; done: number; message?: string }

/**
 * Watch (hold future orders for review) or block (stop future orders) the
 * customer behind an order. Values come from the order, not the form.
 */
export async function watchOrBlock(ref: string, prev: WatchState, formData: FormData): Promise<WatchState> {
  const staff = await requireStaff(["admin"])
  const order = findOrder(normaliseOrderRef(ref))
  if (!order) return { error: "That order doesn't exist any more.", done: prev.done }

  const kind = formData.get("kind") === "block" ? "block" : "watch"
  const reason = String(formData.get("reason") ?? "").trim().slice(0, REASON_MAX)
  // The order doesn't carry an IP or device hash here; the backend adds that when it has one.
  const values: Record<BlockField, string | null> = { email: order.email, phone: order.phone, username: order.username, device: null }
  const fields = BLOCK_FIELDS.map((f) => f.value).filter((field) => formData.get(field) === "on" && values[field])

  if (fields.length === 0) return { error: "Choose at least one detail.", field: "fields", done: prev.done }
  if (!reason) return { error: `Say why you're ${kind === "block" ? "blocking" : "watching"} them.`, field: "reason", done: prev.done }

  const results = fields.map((field) => addBlockEntry(staff, field, values[field]!, kind, reason, order.ref))
  refresh()
  const changed = results.filter((r) => r !== "unchanged").length
  return {
    error: null,
    done: prev.done + 1,
    message:
      changed === 0
        ? "Already on the list"
        : kind === "block"
          ? "Blocked. Future orders with these details are stopped"
          : "Watching. Future orders with these details are held for review",
  }
}
