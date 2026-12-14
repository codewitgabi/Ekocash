import "server-only"

import { refPath, staffAction, staffApi, staffData } from "@/lib/admin/api"
import type { BlockEntry, BlockField } from "@/lib/admin/blocklist"
import { toAdminOrder, type AdminOrder, type AdminOrderDto } from "@/lib/admin/ops-types"
import { toMs } from "@/lib/backend"
import type { ReviewReason } from "@/lib/order-types"

/**
 * Orders held for review, longest waiting first, with the real reason, a
 * ready-made sentence about it, the customer's history and any blocklist
 * matches.
 */

export type CustomerHistory = {
  placed: number
  paid: number
  delivered: number
  refunded: number
  failed: number
  disputed: number
  firstSeen: number
}

export type ReviewItem = {
  order: AdminOrder
  heldAt: number
  reason: ReviewReason | null
  detail: string
  history: CustomerHistory
  matches: BlockEntry[]
}

type ReviewDto = {
  items: {
    order: AdminOrderDto
    heldAt: string | null
    reason: ReviewReason | null
    detail: string
    history: Omit<CustomerHistory, "firstSeen"> & { firstSeen: string }
    matches: (Omit<BlockEntry, "at" | "reason" | "staffName"> & { at: string; reason: string | null; staffName: string | null })[]
  }[]
  count: number
}

export async function getReviewQueue(): Promise<ReviewItem[]> {
  const d = await staffData<ReviewDto>("/admin/review")
  return d.items.map((item) => {
    const order = toAdminOrder(item.order)
    return {
      ...item,
      order,
      heldAt: toMs(item.heldAt) ?? order.createdAt,
      history: { ...item.history, firstSeen: toMs(item.history.firstSeen) ?? order.createdAt },
      matches: item.matches.map((m) => ({
        ...m,
        at: toMs(m.at) ?? 0,
        reason: m.reason ?? "",
        staffName: m.staffName ?? "A former staff member",
      })),
    }
  })
}

/** For the sidebar badge. 0 if it can't be read. */
export async function reviewCount(): Promise<number> {
  const res = await staffApi<ReviewDto>("/admin/review")
  return res.ok ? res.data.count : 0
}

export type WatchResult =
  { ok: true; added: number; upgraded: number; unchanged: number } | { ok: false; reason: "not_allowed" | "invalid" | "unavailable" }

/** Watches or blocks the customer behind an order, using the values on the order. */
export async function watchOrBlockOrder(ref: string, fields: BlockField[], kind: "watch" | "block", reason: string): Promise<WatchResult> {
  const res = await staffAction<{ added: number; upgraded: number; unchanged: number }>(`/admin/review/${refPath(ref)}/blocklist`, {
    method: "POST",
    body: { fields, kind, reason },
  })
  if (res.ok) return { ok: true, ...res.data }
  if (res.error === "not_allowed" || res.error === "not_found") return { ok: false, reason: "not_allowed" }
  return { ok: false, reason: res.error === "validation_failed" ? "invalid" : "unavailable" }
}
