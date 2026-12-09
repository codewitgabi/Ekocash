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
}

const log = ((globalThis as { __ekAudit?: AuditEntry[] }).__ekAudit ??= [])

export function recordAudit(entry: Omit<AuditEntry, "id" | "at" | "orderRef"> & { orderRef?: string }) {
  log.push({ ...entry, orderRef: entry.orderRef ?? null, id: randomUUID(), at: Date.now() })
}

/** Newest first. */
export function recentAudit(limit: number): AuditEntry[] {
  return log.slice(-limit).reverse()
}

/** Everything recorded about one order, newest first. */
export function auditForOrder(ref: string): AuditEntry[] {
  return log.filter((entry) => entry.orderRef === ref).reverse()
}
