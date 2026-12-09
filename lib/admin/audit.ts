import "server-only"

import { randomUUID } from "node:crypto"

/**
 * Append-only audit log of staff actions. Kept in server memory until the
 * backend's audit API is ready; the backend will write these itself.
 */

export type AuditActor = { id: string; name: string }

export type AuditEntry = {
  id: string
  at: number
  /** null for the system (jobs, webhooks). */
  actor: AuditActor | null
  /** Machine name, e.g. "staff.sign_in", "order.delivered". */
  action: string
  /** One line for people, e.g. "Signed in". */
  summary: string
  orderRef: string | null
  /** Structured facts behind the summary (amounts, before/after), for checking later. */
  detail: Record<string, unknown> | null
}

const log = ((globalThis as { __ekAudit?: AuditEntry[] }).__ekAudit ??= [])

export function recordAudit(
  entry: Omit<AuditEntry, "id" | "at" | "orderRef" | "detail"> & { orderRef?: string; detail?: Record<string, unknown> }
) {
  log.push({ ...entry, orderRef: entry.orderRef ?? null, detail: entry.detail ?? null, id: randomUUID(), at: Date.now() })
}

/** Newest first. */
export function recentAudit(limit: number): AuditEntry[] {
  return log.slice(-limit).reverse()
}

/** Everything recorded about one order, newest first. */
export function auditForOrder(ref: string): AuditEntry[] {
  return log.filter((entry) => entry.orderRef === ref).reverse()
}

export type AuditQuery = {
  /** Staff id, "system", or "" for anyone. */
  actor: string
  /** Exact action, an area like "order." (prefix), or "" for any. */
  action: string
  orderRef: string
  /** Timestamps, inclusive start and exclusive end; null for open-ended. */
  from: number | null
  to: number | null
}

/** Matching entries, newest first. */
export function searchAudit(query: AuditQuery): AuditEntry[] {
  const ref = query.orderRef.trim().toUpperCase()
  return log
    .filter((entry) => {
      if (query.actor === "system" ? entry.actor !== null : query.actor && entry.actor?.id !== query.actor) return false
      if (query.action && !(query.action.endsWith(".") ? entry.action.startsWith(query.action) : entry.action === query.action)) return false
      if (ref && !entry.orderRef?.includes(ref)) return false
      if (query.from !== null && entry.at < query.from) return false
      if (query.to !== null && entry.at >= query.to) return false
      return true
    })
    .reverse()
}

/** Everyone who has an entry, by name, for the filter. */
export function auditActors(): AuditActor[] {
  const byId = new Map<string, AuditActor>()
  for (const entry of log) if (entry.actor) byId.set(entry.actor.id, entry.actor)
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name))
}

/** Every action recorded so far, sorted, for the filter. */
export function auditActions(): string[] {
  return [...new Set(log.map((entry) => entry.action))].sort()
}
