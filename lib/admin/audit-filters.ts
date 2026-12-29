/** Audit log filters, read from and written to the URL. Shared by server and browser. */

export const AUDIT_PAGE_SIZE = 50

/** Action areas for the filter; a trailing dot matches every action in the area. */
export const AUDIT_AREAS = [
  { value: "order.", label: "Orders" },
  { value: "float.", label: "Float" },
  { value: "settings.", label: "Settings" },
  { value: "delivery.", label: "Delivery" },
  { value: "popup_rule.", label: "Pop-up rules" },
  { value: "blocklist.", label: "Blocklist" },
  { value: "staff.", label: "Staff sign-in, 2FA and passwords" },
  { value: "orders.", label: "Order exports" },
  { value: "reports.", label: "Report exports" },
  { value: "reconciliation.", label: "Reconciliation" },
] as const

export type AuditFilters = { actor: string; action: string; order: string; from: string; to: string; page: number }

type Params = Record<string, string | string[] | undefined>

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? ""
const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))

export function parseAuditFilters(params: Params): AuditFilters {
  const page = Number.parseInt(one(params.page), 10)
  return {
    actor: one(params.actor).slice(0, 64),
    action: /^[a-z_.]{0,64}$/.test(one(params.action)) ? one(params.action) : "",
    order: one(params.order).trim().slice(0, 20),
    from: isDate(one(params.from)) ? one(params.from) : "",
    to: isDate(one(params.to)) ? one(params.to) : "",
    page: Number.isFinite(page) && page > 1 ? page : 1,
  }
}

/** The query string for these filters, leaving out defaults. */
export function auditQuery(filters: AuditFilters, change: Partial<AuditFilters> = {}): string {
  const next = { ...filters, ...change }
  const params = new URLSearchParams()
  for (const key of ["actor", "action", "order", "from", "to"] as const) if (next[key]) params.set(key, next[key])
  if (next.page > 1) params.set("page", String(next.page))
  const query = params.toString()
  return query ? `?${query}` : ""
}
