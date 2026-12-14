/**
 * Staff alerts (staff-alerts-handoff.md): what the backend sends when an
 * order needs someone, and how it reads to staff. Shared by the server and
 * the console. public/admin/sw.js words push notifications the same way;
 * change both together.
 */

import { reviewLabel } from "@/lib/admin/review-reasons"
import { formatUnits } from "@/lib/money"

export type StaffAlertType = "order.queued" | "order.flagged" | "test"
export type QueuedReason = "paid" | "approved" | "requeued" | "released"

export type StaffAlert = {
  id: string
  type: StaffAlertType
  at: string
  reason: QueuedReason | null
  order: { ref: string; packageName: string; units: number; totalKobo: number; reviewReason: string | null } | null
  queue: { waiting: number } | null
}

const QUEUED_TITLES: Record<QueuedReason, string> = {
  paid: "New order to deliver",
  approved: "Approved order to deliver",
  requeued: "Order back in the queue",
  released: "Order back in the queue",
}

/** The alert as staff read it, and where it takes them. null for anything this console doesn't know. */
export function describeAlert(alert: StaffAlert): { title: string; body: string; href: string } | null {
  const order = alert.order
  if (alert.type === "order.queued" && order) {
    const waiting = alert.queue?.waiting
    const queue = waiting && waiting > 1 ? ` · ${formatUnits(waiting)} waiting` : ""
    return {
      title: QUEUED_TITLES[alert.reason ?? "paid"] ?? QUEUED_TITLES.paid,
      body: `${order.ref} · ${formatUnits(order.units)} Game Naira${queue}`,
      href: "/admin/queue",
    }
  }
  if (alert.type === "order.flagged" && order) {
    const why = reviewLabel(order.reviewReason)
    return { title: "Order held for review", body: `${order.ref}${why ? ` · ${why}` : ""}`, href: "/admin/review" }
  }
  return null
}

/** Parses one server-sent event's data. null if it isn't an alert. */
export function parseAlert(data: string): StaffAlert | null {
  try {
    const value = JSON.parse(data) as Partial<StaffAlert> | null
    if (!value || typeof value.id !== "string" || typeof value.type !== "string") return null
    return {
      id: value.id,
      type: value.type as StaffAlertType,
      at: String(value.at ?? ""),
      reason: value.reason ?? null,
      order: value.order ?? null,
      queue: value.queue ?? null,
    }
  } catch {
    return null
  }
}
