import "server-only"

import { randomUUID } from "node:crypto"

import { recordAudit } from "@/lib/admin/audit"
import type { Staff } from "@/lib/admin/staff"

/**
 * Blocked and watched customers. "block" stops new orders; "watch" holds
 * them for review. Server memory until the backend's blocklist API is
 * connected (it checks at order time); resets on restart.
 */

export const BLOCK_FIELDS = [
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
  { value: "username", label: "Game username" },
] as const

export type BlockField = (typeof BLOCK_FIELDS)[number]["value"]
export type BlockKind = "block" | "watch"

export type BlockEntry = {
  id: string
  field: BlockField
  /** Lower-cased, trimmed. */
  value: string
  kind: BlockKind
  reason: string
  staffName: string
  at: number
}

const entries: BlockEntry[] = ((globalThis as { __ekBlocklist?: BlockEntry[] }).__ekBlocklist ??= [])

const normalise = (value: string) => value.trim().toLowerCase()

export function allBlockEntries(): BlockEntry[] {
  return entries.slice().reverse()
}

/** Entries that match any of these customer details. */
export function blockMatches(details: Partial<Record<BlockField, string | null>>): BlockEntry[] {
  return entries.filter((entry) => {
    const value = details[entry.field]
    return value ? normalise(value) === entry.value : false
  })
}

/**
 * Adds or upgrades an entry (watch → block). Returns what changed, for the
 * toast: "added", "upgraded" or "unchanged".
 */
export function addBlockEntry(staff: Staff, field: BlockField, value: string, kind: BlockKind, reason: string, orderRef?: string) {
  const clean = normalise(value)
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
  })
  return existing ? ("upgraded" as const) : ("added" as const)
}
