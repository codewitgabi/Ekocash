/**
 * Staff alerts: what the backend sends when something needs a person, and
 * how it reads to staff. Shared by the server and the console. public/admin/sw.js words push notifications the same way;
 * change both together.
 */

import { deliveryErrorLabel } from "@/lib/admin/delivery-types"
import { reviewLabel } from "@/lib/admin/review-reasons"
import { formatDateTime } from "@/lib/dates"
import { formatKobo, formatUnits } from "@/lib/money"

export type StaffAlertType =
  | "delivery.unconfirmed"
  | "delivery.paused"
  | "delivery.stalled"
  | "order.flagged"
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
  /** On delivery events. Each type sends only the fields it needs. */
  delivery: {
    errorCode?: string | null
    pauseReason?: string | null
    staffName?: string | null
    /** When the delivery worker last reached the game. */
    lastSeenAt?: string | null
    refundedOrders?: number | null
  } | null
  payment: { amountKobo: number; currency: string } | null
  support: { ticketId: string; topic: string; orderRef: string | null } | null
  float: { accountLabel: string | null; available: number; lowFloatUnits: number } | null
  reconciliation: { day: string; amountMismatch: number; missingAtFlutterwave: number; missingHere: number; error: string | null } | null
  staff: { id: string; name: string } | null
}

export type AlertTone = "info" | "warning"
export type AlertText = {
  title: string
  body: string
  href: string
  tone: AlertTone
  /** Orders aren't going out: the alert stays up until someone deals with it. */
  urgent?: boolean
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
    case "delivery.unconfirmed": {
      if (!order) break
      const error = deliveryErrorLabel(alert.delivery?.errorCode ?? null)
      return {
        title: "Delivery unconfirmed",
        body: `${order.ref} · ${formatUnits(order.units)} Game Naira${error ? ` · ${error}` : ""} · check whether it arrived`,
        href: "/admin/deliveries",
        tone: "warning",
      }
    }
    case "delivery.paused": {
      const d = alert.delivery
      const title =
        alert.reason === "system" ? "Delivery paused automatically" : `Delivery paused${d?.staffName ? ` by ${d.staffName}` : ""}`
      return {
        title,
        body: d?.pauseReason ?? "Orders still go through and are sent once delivery resumes",
        href: "/admin/deliveries",
        tone: "warning",
        urgent: alert.reason === "system",
      }
    }
    case "delivery.stalled": {
      if (alert.reason === "orders_refunded") {
        const n = alert.delivery?.refundedOrders
        return {
          title: `${n ? plural(n, "order", "orders") : "Orders"} refunded without being delivered`,
          body: `${n === 1 ? "It" : "They"} waited too long to be sent · check why delivery is held up`,
          href: "/admin/deliveries?tab=failed",
          tone: "warning",
          urgent: true,
        }
      }
      const lastSeen = Date.parse(alert.delivery?.lastSeenAt ?? "")
      return {
        title: "Delivery has gone quiet",
        body: `${lastSeen ? `Last reached the game ${formatDateTime(lastSeen)}` : "It hasn't reached the game for a while"} · paid orders may not be going out`,
        href: "/admin/deliveries",
        tone: "warning",
        urgent: true,
      }
    }
    case "order.flagged": {
      if (!order) break
      const why = reviewLabel(order.reviewReason)
      return { title: "Order held for review", body: `${order.ref}${why ? ` · ${why}` : ""}`, href: "/admin/review", tone: "warning" }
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
      delivery: objectOrNull(value.delivery),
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
