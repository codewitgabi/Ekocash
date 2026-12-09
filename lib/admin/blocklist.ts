import "server-only"

import { randomUUID } from "node:crypto"

import { recordAudit } from "@/lib/admin/audit"
import type { Staff } from "@/lib/admin/staff"
import { normalisePhone } from "@/lib/phone"

/**
 * Blocked and watched customers. "block" stops new orders; "watch" holds
 * them for review. Server memory until the backend's blocklist API is
 * connected (it checks at order time); resets on restart.
 */

export const BLOCK_FIELDS = [
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
  { value: "username", label: "Game username" },
  { value: "device", label: "IP or device hash" },
] as const

export type BlockField = (typeof BLOCK_FIELDS)[number]["value"]
export type BlockKind = "block" | "watch"

export type BlockEntry = {
  id: string
  field: BlockField
  /** Lower-cased and trimmed; phones as +234…. */
  value: string
  kind: BlockKind
  reason: string
  staffName: string
  at: number
}

const entries: BlockEntry[] = ((globalThis as { __ekBlocklist?: BlockEntry[] }).__ekBlocklist ??= [])

function normalise(field: BlockField, value: string): string {
  if (field === "phone") return normalisePhone(value) ?? value.trim()
  return value.trim().toLowerCase()
}

/** Checks a value an admin typed. Returns an error message, or null if it's fine. */
export function blockValueError(field: BlockField, value: string): string | null {
  const v = value.trim()
  if (!v) return "Enter the value to match."
  if (v.length > 200) return "That's too long to be a real value."
  if (field === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Enter a full email address, like name@example.com."
  if (field === "phone" && !normalisePhone(v)) return "Enter a Nigerian mobile number, like 0803 123 4567."
  return null
}

export function allBlockEntries(): BlockEntry[] {
  return entries.slice().reverse()
}

/** Entries that match any of these customer details. */
export function blockMatches(details: Partial<Record<BlockField, string | null>>): BlockEntry[] {
  return entries.filter((entry) => {
    const value = details[entry.field]
    return value ? normalise(entry.field, value) === entry.value : false
  })
}

/**
 * Adds or upgrades an entry (watch → block). Returns what changed, for the
 * toast: "added", "upgraded" or "unchanged".
 */
export function addBlockEntry(staff: Staff, field: BlockField, value: string, kind: BlockKind, reason: string, orderRef?: string) {
  const clean = normalise(field, value)
  const existing = entries.find((entry) => entry.field === field && entry.value === clean)
  if (existing && (existing.kind === kind || existing.kind === "block")) return "unchanged" as const

  if (existing) {
    Object.assign(existing, { kind, reason, staffName: staff.name, at: Date.now() })
  } else {
    entries.push({ id: randomUUID(), field, value: clean, kind, reason, staffName: staff.name, at: Date.now() })
  }
  const fieldLabel = BLOCK_FIELDS.find((f) => f.value === field)?.label.toLowerCase() ?? field
  recordAudit({
    actor: { id: staff.id, name: staff.name },
    action: kind === "block" ? "blocklist.blocked" : "blocklist.watched",
    summary: `${kind === "block" ? "Blocked" : "Watching"} ${fieldLabel} ${clean}`,
    orderRef,
    detail: { field, value: clean, kind, reason, previousKind: existing ? "watch" : null },
  })
  return existing ? ("upgraded" as const) : ("added" as const)
}

/** Takes an entry off the list. Future orders with that detail go through as normal. */
export function removeBlockEntry(staff: Staff, id: string): boolean {
  const index = entries.findIndex((entry) => entry.id === id)
  if (index === -1) return false
  const [entry] = entries.splice(index, 1)
  const fieldLabel = BLOCK_FIELDS.find((f) => f.value === entry.field)?.label.toLowerCase() ?? entry.field
  recordAudit({
    actor: { id: staff.id, name: staff.name },
    action: "blocklist.removed",
    summary: `Removed ${fieldLabel} ${entry.value} from the ${entry.kind === "block" ? "blocklist" : "watch list"}`,
    detail: { field: entry.field, value: entry.value, kind: entry.kind, originalReason: entry.reason, addedBy: entry.staffName },
  })
  return true
}
