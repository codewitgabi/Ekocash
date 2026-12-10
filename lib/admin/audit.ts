import "server-only"

/**
 * The audit log. The backend writes every entry (staff sign-in and
 * management, orders, float, blocklist, settings, the shop); the console
 * reads them back through the backend's audit endpoint
 * (reports-audit-handoff.md), which isn't connected yet. Until then, each
 * order page and the overview show their entries from the operations API.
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

export type AuditQuery = {
  /** Staff id, "system", or "" for anyone. */
  actor: string
  /** Exact action, an area like "order." (prefix), or "" for any. */
  action: string
  orderRef: string
  /** Lagos days, "YYYY-MM-DD", inclusive; "" for open-ended. */
  from: string
  to: string
  page: number
}

export type AuditPage = {
  entries: AuditEntry[]
  total: number
  page: number
  pageCount: number
  actors: AuditActor[]
  actions: string[]
}

/** Matching entries, newest first, or null until the backend's audit endpoint is connected. */
export async function getAuditPage(query: AuditQuery): Promise<AuditPage | null> {
  void query
  return null
}
