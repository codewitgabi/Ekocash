import "server-only"

import { staffAction, staffData } from "@/lib/admin/api"
import { toMs } from "@/lib/backend"
import { normalisePhone } from "@/lib/phone"

/**
 * Blocked and watched customers. "block" stops new orders; "watch" holds
 * them for review. The backend
 * normalises values (phones as +234… or +233…) and checks them at order time.
 */

export const BLOCK_FIELDS = [
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
  { value: "username", label: "Game username" },
  { value: "device", label: "IP address" },
] as const

export type BlockField = (typeof BLOCK_FIELDS)[number]["value"]
export type BlockKind = "block" | "watch"

export type BlockEntry = {
  id: string
  field: BlockField
  /** As the backend stored it; phones as +234… or +233…. */
  value: string
  kind: BlockKind
  reason: string
  staffName: string
  at: number
}

/** Checks a value an admin typed, for a clear message before the backend checks it again. */
export function blockValueError(field: BlockField, value: string): string | null {
  const v = value.trim()
  if (!v) return "Enter the value to match."
  if (v.length > 200) return "That's too long to be a real value."
  if (field === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Enter a full email address, like name@example.com."
  if (field === "phone" && !normalisePhone(v)) return "Enter a Nigerian or Ghanaian mobile number, like 0803 123 4567 or 024 123 4567."
  return null
}

type ListDto = {
  entries: (Omit<BlockEntry, "at" | "reason" | "staffName"> & { at: string; reason: string | null; staffName: string | null })[]
  counts: { block: number; watch: number }
}

/** Matching entries, newest first, and the counts for the whole list. */
export async function getBlocklist(filters: { q: string; field: string; kind: string }) {
  const params = new URLSearchParams()
  if (filters.q) params.set("q", filters.q)
  if (filters.field) params.set("field", filters.field)
  if (filters.kind) params.set("kind", filters.kind)
  const query = params.toString()
  const d = await staffData<ListDto>(`/admin/blocklist${query ? `?${query}` : ""}`)
  return {
    counts: d.counts,
    entries: d.entries.map((e): BlockEntry => ({
      ...e,
      at: toMs(e.at) ?? 0,
      reason: e.reason ?? "",
      staffName: e.staffName ?? "A former staff member",
    })),
  }
}

export type AddResult = "added" | "upgraded" | "unchanged" | "invalid_value" | "invalid" | "unavailable"

/** Adds an entry, or upgrades watch to block. */
export async function addBlockEntry(field: BlockField, value: string, kind: BlockKind, reason: string): Promise<AddResult> {
  const res = await staffAction<{ result: "added" | "upgraded" }>("/admin/blocklist", {
    method: "POST",
    body: { field, value, kind, reason },
  })
  if (res.ok) return res.data.result
  if (res.error === "unchanged") return "unchanged"
  if (res.error === "validation_failed") return (res.fields as Record<string, string> | undefined)?.value ? "invalid_value" : "invalid"
  return "unavailable"
}

/** Takes an entry off the list. Orders it already held stay in review. */
export async function removeBlockEntry(id: string): Promise<"ok" | "not_found" | "unavailable"> {
  const res = await staffAction(`/admin/blocklist/${encodeURIComponent(id)}`, { method: "DELETE" })
  if (res.ok) return "ok"
  return res.error === "not_found" ? "not_found" : "unavailable"
}
