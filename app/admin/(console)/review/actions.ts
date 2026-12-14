"use server"

import { refresh } from "next/cache"

import { BLOCK_FIELDS, type BlockField } from "@/lib/admin/blocklist"
import { REASON_MAX } from "@/lib/admin/order-actions"
import { watchOrBlockOrder } from "@/lib/admin/review"
import { requireStaff } from "@/lib/admin/session"
import { normaliseOrderRef } from "@/lib/order-ref"

export type WatchState = { error: string | null; field?: "fields" | "reason"; done: number; message?: string }

/**
 * Watch (hold future orders for review) or block (stop future orders) the
 * customer behind an order. Values come from the order, not the form.
 */
export async function watchOrBlock(ref: string, prev: WatchState, formData: FormData): Promise<WatchState> {
  await requireStaff(["admin"])
  const kind = formData.get("kind") === "block" ? "block" : "watch"
  const reason = String(formData.get("reason") ?? "")
    .trim()
    .slice(0, REASON_MAX)
  // The backend uses the values on the order (email, phone, username and its IP); only the choices are sent.
  const fields: BlockField[] = BLOCK_FIELDS.map((f) => f.value).filter((field) => formData.get(field) === "on")

  if (fields.length === 0) return { error: "Choose at least one detail.", field: "fields", done: prev.done }
  if (!reason) return { error: `Say why you're ${kind === "block" ? "blocking" : "watching"} them.`, field: "reason", done: prev.done }

  const result = await watchOrBlockOrder(normaliseOrderRef(ref), fields, kind, reason)
  if (!result.ok) {
    return {
      error:
        result.reason === "not_allowed"
          ? "This order can't be used for that now. Reload the page."
          : "That didn't go through. Try again in a moment.",
      done: prev.done,
    }
  }
  refresh()
  const changed = result.added + result.upgraded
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
