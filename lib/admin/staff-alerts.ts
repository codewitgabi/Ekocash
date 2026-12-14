/**
 * Staff alerts: what the backend sends when something needs a person, and
 * how it reads to staff. Shared by the server
 * and the console. public/admin/sw.js words push notifications the same way;
 * change both together.
 */

import { reviewLabel } from "@/lib/admin/review-reasons"
import { formatKobo, formatUnits } from "@/lib/money"

export type StaffAlertType =
  | "order.queued"
  | "order.flagged"
  | "order.delivery_failed"
  | "payment.needs_check"
  | "support.message"
  | "float.low"
  | "reconciliation.attention"
  | "staff.locked"
  | "test"

export type StaffAlert = {
  id: string
  /** Kept as a string: the backend may add types, which read as a generic alert. */
  type: string
  at: string
  reason: string | null
  order: { ref: string; packageName: string; units: number; totalKobo: number; reviewReason: string | null } | null
  queue: { waiting: number } | null
  payment: { amountKobo: number; currency: string } | null
  support: { ticketId: string; topic: string; orderRef: string | null } | null
  float: { accountLabel: string | null; available: number; lowFloatUnits: number } | null
  reconciliation: { day: string; amountMismatch: number; missingAtFlutterwave: number; missingHere: number; error: string | null } | null
  staff: { id: string; name: string } | null
}

export type AlertTone = "info" | "warning"
export type AlertText = { title: string; body: string; href: string; tone: AlertTone }

const QUEUED_TITLES: Record<string, string> = {
  paid: "New order to deliver",
  approved: "Approved order to deliver",
  requeued: "Order back in the queue",
  released: "Order back in the queue",
}

const FAIL_LABELS: Record<string, string> = {
  username_not_found: "username not found",
  cannot_receive: "account can't receive game cash",
  not_enough_float: "not enough game cash to send",
  game_unavailable: "game down or not responding",
  other: "something else went wrong",
}

const orderHref = (ref: string) => `/admin/orders/${encodeURIComponent(ref)}`
const plural = (n: number, one: string, many: string) => `${formatUnits(n)} ${n === 1 ? one : many}`

/** Minor units in any currency: (1465000, "NGN") → "₦14,650"; (1000, "USD") → "US$10.00" */
function paymentAmount(minor: number, currency: string): string {
  if (currency === "NGN") return formatKobo(minor)
  try {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(minor / 100)
  } catch {
    return `${currency} ${(minor / 100).toFixed(2)}`
  }
}

/** "2026-12-13" → "13 Dec" */
function shortDay(day: string): string {
  const date = new Date(`${day}T12:00:00Z`)
  return Number.isNaN(date.getTime()) ? day : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })
}

/** The alert as staff read it, and where it takes them. null for the test push, which never arrives live. */
export function describeAlert(alert: StaffAlert): AlertText | null {
  const { order } = alert

  switch (alert.type) {
    case "order.queued": {
      if (!order) break
      const waiting = alert.queue?.waiting
      const queue = waiting && waiting > 1 ? ` · ${formatUnits(waiting)} waiting` : ""
      return {
        title: QUEUED_TITLES[alert.reason ?? "paid"] ?? QUEUED_TITLES.paid,
        body: `${order.ref} · ${formatUnits(order.units)} Game Naira${queue}`,
        href: "/admin/queue",
        tone: "info",
      }
    }
    case "order.flagged": {
      if (!order) break
      const why = reviewLabel(order.reviewReason)
      return { title: "Order held for review", body: `${order.ref}${why ? ` · ${why}` : ""}`, href: "/admin/review", tone: "warning" }
    }
    case "order.delivery_failed": {
      if (!order) break
      const why = FAIL_LABELS[alert.reason ?? ""] ?? FAIL_LABELS.other
      return { title: "Delivery failed", body: `${order.ref} · ${why}`, href: orderHref(order.ref), tone: "warning" }
    }
    case "payment.needs_check": {
      if (!order) break
      const p = alert.payment
      const amount = p ? paymentAmount(p.amountKobo, p.currency) : null
      const what =
        alert.reason === "second_payment"
          ? `second payment${amount ? ` of ${amount}` : ""}`
          : `paid in ${p?.currency ?? "another currency"}${amount ? ` (${amount})` : ""}`
      return { title: "Payment to check", body: `${order.ref} · ${what}`, href: orderHref(order.ref), tone: "warning" }
    }
    case "support.message": {
      const s = alert.support
      if (!s) break
      return {
        title: "New support message",
        body: [s.ticketId, s.topic, s.orderRef].filter(Boolean).join(" · "),
        // The ref is what the customer typed: search for it rather than assume the order exists.
        href: s.orderRef ? `/admin/orders?q=${encodeURIComponent(s.orderRef)}` : "/admin/orders",
        tone: "info",
      }
    }
    case "float.low": {
      const f = alert.float
      if (!f) break
      if (alert.reason === "short" && order) {
        return {
          title: `No float covers ${order.ref}`,
          body: `It needs ${formatUnits(order.units)}; the most any account has is ${formatUnits(f.available)}`,
          href: "/admin/float",
          tone: "warning",
        }
      }
      return {
        title: "Float low",
        body: `${f.accountLabel ?? "An account"} has ${formatUnits(f.available)} left (alert at ${formatUnits(f.lowFloatUnits)})`,
        href: "/admin/float",
        tone: "warning",
      }
    }
    case "reconciliation.attention": {
      const r = alert.reconciliation
      if (alert.reason === "failed") {
        return {
          title: "Last night's reconciliation didn't run",
          body: r?.error ?? "Run it again from the reconciliation page",
          href: "/admin/reconciliation",
          tone: "warning",
        }
      }
      if (!r) break
      const parts = [
        r.amountMismatch && plural(r.amountMismatch, "amount differs", "amounts differ"),
        r.missingAtFlutterwave && `${formatUnits(r.missingAtFlutterwave)} not at Flutterwave`,
        r.missingHere && `${formatUnits(r.missingHere)} missing here`,
      ].filter(Boolean)
      return {
        title: `Reconciliation for ${shortDay(r.day)} needs a look`,
        body: parts.join(" · ") || "Open it to see what differs",
        href: "/admin/reconciliation",
        tone: "warning",
      }
    }
    case "staff.locked": {
      const s = alert.staff
      if (!s) break
      return {
        title: "Staff account locked",
        body: `${s.name}'s account was locked after too many wrong ${alert.reason === "code" ? "codes" : "passwords"}`,
        href: "/admin/staff",
        tone: "warning",
      }
    }
    case "test":
      return null
  }
  return { title: "Something needs you in the console", body: "Open the console to see what's new", href: "/admin", tone: "info" }
}

function objectOrNull<T>(value: unknown): T | null {
  return value && typeof value === "object" ? (value as T) : null
}

/** Parses one server-sent event's data. null if it isn't an alert. */
export function parseAlert(data: string): StaffAlert | null {
  try {
    const value = JSON.parse(data) as Record<string, unknown> | null
    if (!value || typeof value.id !== "string" || typeof value.type !== "string") return null
    return {
      id: value.id,
      type: value.type,
      at: String(value.at ?? ""),
      reason: typeof value.reason === "string" ? value.reason : null,
      order: objectOrNull(value.order),
      queue: objectOrNull(value.queue),
      payment: objectOrNull(value.payment),
      support: objectOrNull(value.support),
      float: objectOrNull(value.float),
      reconciliation: objectOrNull(value.reconciliation),
      staff: objectOrNull(value.staff),
    }
  } catch {
    return null
  }
}
