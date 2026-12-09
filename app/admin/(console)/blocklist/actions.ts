"use server"

import { refresh } from "next/cache"

import type { ConfirmActionState } from "@/components/admin/ConfirmActionDialog"
import { addBlockEntry, BLOCK_FIELDS, blockValueError, removeBlockEntry, type BlockField } from "@/lib/admin/blocklist"
import { REASON_MAX } from "@/lib/admin/order-actions"
import { requireStaff } from "@/lib/admin/session"

export type AddEntryState = { error: string | null; field?: "field" | "value" | "reason"; done: number }

export async function addEntry(prev: AddEntryState, formData: FormData): Promise<AddEntryState> {
  const staff = await requireStaff(["admin"])
  const field = String(formData.get("field") ?? "") as BlockField
  const value = String(formData.get("value") ?? "")
  const kind = formData.get("kind") === "block" ? "block" : "watch"
  const reason = String(formData.get("reason") ?? "").trim().slice(0, REASON_MAX)

  if (!BLOCK_FIELDS.some((f) => f.value === field)) return { error: "Choose what to match on.", field: "field", done: prev.done }
  const valueError = blockValueError(field, value)
  if (valueError) return { error: valueError, field: "value", done: prev.done }
  if (!reason) return { error: `Say why you're ${kind === "block" ? "blocking" : "watching"} this.`, field: "reason", done: prev.done }

  if (addBlockEntry(staff, field, value, kind, reason) === "unchanged") {
    return { error: kind === "watch" ? "That's already on the list." : "That's already blocked.", field: "value", done: prev.done }
  }
  refresh()
  return { error: null, done: prev.done + 1 }
}

export async function removeEntry(id: string, prev: ConfirmActionState): Promise<ConfirmActionState> {
  const staff = await requireStaff(["admin"])
  if (!removeBlockEntry(staff, id)) return { error: "That entry was already removed. Reload the page.", done: prev.done }
  refresh()
  return { error: null, done: prev.done + 1 }
}
