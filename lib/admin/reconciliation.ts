import "server-only"

import { leaveIfNotAllowed, serviceDown, staffAction, staffApi } from "@/lib/admin/api"
import { toMs } from "@/lib/backend"
import { formatMoney } from "@/lib/money"
import type { OrderStatus } from "@/lib/order-status"

/**
 * Payment reconciliation. Each night the backend compares Flutterwave's
 * successful transactions with the shop's recorded payments and re-checks
 * orders stuck waiting for payment; the stuck-order re-check also runs every
 * 15 minutes. Staff close the items that didn't match.
 */

export type ReconTab = "open" | "resolved"
export type ReconKind = "missing_here" | "amount_mismatch" | "missing_at_flutterwave"
export type ReconAction = "recorded" | "held" | "none"

export type ReconRun = {
  id: string
  day: string
  trigger: "schedule" | "staff"
  /**
   * "daily": the Flutterwave comparison plus the stuck-order re-check (nightly
   * or "Check now"). "stuck": a 15-minute stuck-order re-check that found a
   * payment; its comparison counts are 0.
   */
  scope: "daily" | "stuck"
  staffName: string | null
  startedAt: number
  finishedAt: number | null
  status: "running" | "completed" | "failed"
  error: string | null
  /** `count` covers both currencies; the totals are naira-only and cedi-only, never added together. */
  flutterwave: { count: number; totalKobo: number; totalPesewas: number }
  matched: number
  missingHere: number
  amountMismatch: number
  missingAtFlutterwave: number
  stuck: { checked: number; foundPaid: number; notPaid: number; failed: number }
}

export type ReconItem = {
  id: string
  kind: ReconKind
  foundBy: "daily_compare" | "stuck_recheck"
  day: string
  foundAt: number
  orderRef: string | null
  orderStatus: OrderStatus | null
  txRef: string
  flutterwaveId: string | null
  flutterwaveStatus: string | null
  flutterwaveKobo: number | null
  ourKobo: number | null
  /**
   * The transaction's currency, which both amounts are in: a payment is
   * recorded in the currency it came in. Null when Flutterwave has no record
   * of it.
   */
  currency: string | null
  channel: string | null
  email: string | null
  paidAt: number | null
  action: ReconAction
  resolution: { note: string; staffName: string; at: number } | null
}

export type Reconciliation = {
  running: boolean
  runs: ReconRun[]
  items: ReconItem[]
  counts: Record<ReconTab, number>
  page: number
  pageCount: number
}

/** An older backend leaves out `totalPesewas`: it had no cedi transactions. */
type RunDto = Omit<ReconRun, "startedAt" | "finishedAt" | "flutterwave"> & {
  startedAt: string
  finishedAt: string | null
  flutterwave: Omit<ReconRun["flutterwave"], "totalPesewas"> & { totalPesewas?: number }
}
type ItemDto = Omit<ReconItem, "foundAt" | "paidAt" | "resolution"> & {
  foundAt: string
  paidAt: string | null
  resolution: { note: string; staffName: string; at: string } | null
}
type ReconciliationDto = Omit<Reconciliation, "runs" | "items"> & { runs: RunDto[]; items: ItemDto[] }

const toRun = (r: RunDto): ReconRun => ({
  ...r,
  flutterwave: { ...r.flutterwave, totalPesewas: r.flutterwave.totalPesewas ?? 0 },
  startedAt: toMs(r.startedAt) ?? 0,
  finishedAt: toMs(r.finishedAt),
})

/** What a run found at Flutterwave, per currency: "₦731,500", or "₦731,500 · GH₵550.00" with cedi payments. */
export function runTotals(run: Pick<ReconRun, "flutterwave">): string {
  const naira = formatMoney(run.flutterwave.totalKobo, "NGN")
  return run.flutterwave.totalPesewas > 0 ? `${naira} · ${formatMoney(run.flutterwave.totalPesewas, "GHS")}` : naira
}

const toItem = (i: ItemDto): ReconItem => ({
  ...i,
  foundAt: toMs(i.foundAt) ?? 0,
  paidAt: toMs(i.paidAt),
  resolution: i.resolution ? { ...i.resolution, at: toMs(i.resolution.at) ?? 0 } : null,
})

export const MAX_RECON_PAGE = 10_000

/** One tab of items with the recent runs, or null while the backend doesn't have reconciliation yet (404). */
export async function getReconciliation(tab: ReconTab, page: number): Promise<Reconciliation | null> {
  const res = await staffApi<ReconciliationDto>(`/admin/reconciliation?tab=${tab}&page=${page}`)
  if (res.ok) return { ...res.data, runs: res.data.runs.map(toRun), items: res.data.items.map(toItem) }
  if (res.status === 404) return null
  await leaveIfNotAllowed(res)
  return serviceDown(res)
}

/** Open items, for the sidebar. 0 if it can't be read (the sidebar never blocks a page). */
export async function openReconciliationCount(): Promise<number> {
  const res = await staffApi<ReconciliationDto>("/admin/reconciliation?tab=open&page=1")
  return res.ok ? res.data.counts.open : 0
}

export type ReconResult =
  { ok: true } | { ok: false; reason: "not_found" | "already_resolved" | "already_running" | "rate_limited" | "invalid" | "unavailable" }

function failure(error: string): Exclude<ReconResult, { ok: true }> {
  if (error === "not_found" || error === "already_resolved" || error === "already_running" || error === "rate_limited")
    return { ok: false, reason: error }
  return { ok: false, reason: error === "validation_failed" ? "invalid" : "unavailable" }
}

/** Closes an item with a note. Orders and payments are changed from the order page, not here. */
export async function resolveItem(id: string, note: string): Promise<ReconResult> {
  const res = await staffAction(`/admin/reconciliation/items/${encodeURIComponent(id)}/resolve`, { method: "POST", body: { note } })
  return res.ok ? { ok: true } : failure(res.error)
}

/** Starts a check of today (Lagos) so far, plus the stuck orders. */
export async function startCheck(): Promise<ReconResult> {
  const res = await staffAction("/admin/reconciliation/runs", { method: "POST" })
  return res.ok ? { ok: true } : failure(res.error)
}
