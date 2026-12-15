import "server-only"

import { cache } from "react"
import { updateTag } from "next/cache"

import { leaveIfNotAllowed, refPath, serviceDown, staffAction, staffApi, staffData } from "@/lib/admin/api"
import type { DeliveryControl, DeliveryList, DeliveryRow, DeliveryTab, GameSession } from "@/lib/admin/delivery-types"
import { toMs } from "@/lib/backend"
import { SHOP_STATUS_TAG } from "@/lib/shop-status"

/**
 * Automatic delivery, from the backend: its state and controls, the
 * deliveries list, and decisions on sends the game didn't confirm. The
 * backend sends every order itself; staff watch, and decide on the ones that
 * get stuck. Retrying and refunding a held order are in order-actions.ts.
 */

type Iso = string
const ms = (iso: Iso | null | undefined) => toMs(iso) ?? 0

type ControlDto = Omit<DeliveryControl, "pause" | "health" | "onHold" | "gameSession"> & {
  pause: (Omit<NonNullable<DeliveryControl["pause"]>, "at"> & { at: Iso }) | null
  health: Omit<DeliveryControl["health"], "checkedAt"> & { checkedAt: Iso }
  onHold?: number
  gameSession?: (Omit<GameSession, "savedAt" | "lastOkAt"> & { savedAt: Iso | null; lastOkAt: Iso | null }) | null
}

// Read once per request: the console layout and the page both need it.
const fetchControl = cache(() => staffApi<ControlDto>("/admin/delivery"))

export async function getDeliveryControl(): Promise<DeliveryControl> {
  const res = await fetchControl()
  if (!res.ok) {
    await leaveIfNotAllowed(res)
    return serviceDown(res)
  }
  const d = res.data
  return {
    ...d,
    pause: d.pause ? { ...d.pause, at: ms(d.pause.at) } : null,
    health: { ...d.health, checkedAt: ms(d.health.checkedAt) },
    onHold: d.onHold ?? 0,
    gameSession: d.gameSession ? { ...d.gameSession, savedAt: toMs(d.gameSession.savedAt), lastOkAt: toMs(d.gameSession.lastOkAt) } : null,
  }
}

/** For the console's sidebar: paused or not, and how many orders wait for an admin. null when the backend can't say. */
export async function deliverySummary(): Promise<{ paused: boolean; waiting: number } | null> {
  const res = await fetchControl()
  return res.ok ? { paused: res.data.state === "paused", waiting: res.data.unconfirmed + (res.data.onHold ?? 0) } : null
}

export type ControlResult = { ok: true } | { ok: false; reason: "invalid" | "already" | "unavailable" }

async function control(path: string, reason: string | null): Promise<ControlResult> {
  const res = await staffAction(path, { method: "POST", body: { reason } })
  if (res.ok) {
    updateTag(SHOP_STATUS_TAG)
    return { ok: true }
  }
  if (res.error === "validation_failed") return { ok: false, reason: "invalid" }
  if (res.error === "already_paused" || res.error === "already_running") return { ok: false, reason: "already" }
  return { ok: false, reason: "unavailable" }
}

export const pauseDelivery = (reason: string | null) => control("/admin/delivery/pause", reason)
export const resumeDelivery = (reason: string) => control("/admin/delivery/resume", reason)

type RowDto = Omit<DeliveryRow, "at"> & { at: Iso }
type ListDto = Omit<DeliveryList, "items" | "tab" | "counts"> & {
  items: RowDto[]
  counts: { unconfirmed: number; onHold?: number; failed: number; delivered: number }
}

export async function getDeliveries(tab: DeliveryTab, page: number): Promise<DeliveryList> {
  const d = await staffData<ListDto>(`/admin/deliveries?tab=${tab}&page=${page}`)
  const { onHold = 0, ...counts } = d.counts
  return { ...d, tab, items: d.items.map((row) => ({ ...row, at: ms(row.at) })), counts: { ...counts, on_hold: onHold } }
}

export type ResolveInput = { result: "sent"; txRef: string } | { result: "not_sent"; note: string | null }
export type ResolveResult = { ok: true } | { ok: false; reason: "invalid" | "not_unconfirmed" | "unavailable" }

export async function resolveDelivery(ref: string, input: ResolveInput): Promise<ResolveResult> {
  const res = await staffAction(`/admin/deliveries/${refPath(ref)}/resolve`, { method: "POST", body: input })
  if (res.ok) return { ok: true }
  if (res.error === "validation_failed") return { ok: false, reason: "invalid" }
  if (res.error === "not_unconfirmed") return { ok: false, reason: "not_unconfirmed" }
  return { ok: false, reason: "unavailable" }
}
