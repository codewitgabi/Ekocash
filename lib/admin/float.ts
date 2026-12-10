import "server-only"

import { updateTag } from "next/cache"

import { staffAction, staffData } from "@/lib/admin/api"
import type { FloatAccountView, LedgerEntry, TopUpSource } from "@/lib/admin/float-types"
import { toMs } from "@/lib/backend"
import { PACKAGES_TAG } from "@/lib/packages"

/**
 * Float accounts and their ledger, from the backend (OPERATIONS_API_HANDOFF.md,
 * "Float"). Units are held when an order is paid and queued, freed on fail or
 * refund, and spent on delivery; the ledger is append-only.
 */

type Iso = string
type AccountDto = Omit<FloatAccountView, "lastReconciled"> & { lastReconciled: { at: Iso; staffName: string | null } | null }
type FloatDto = { accounts: AccountDto[]; lowFloatUnits: number | null }
type LedgerDto = { entries: (Omit<LedgerEntry, "at"> & { at: Iso })[]; total: number; page: number; pageCount: number }

export type FloatView = { accounts: FloatAccountView[]; lowFloatUnits: number | null }

function toFloat(d: FloatDto): FloatView {
  return {
    lowFloatUnits: d.lowFloatUnits,
    accounts: d.accounts.map((a) => ({
      ...a,
      lastReconciled: a.lastReconciled ? { at: toMs(a.lastReconciled.at) ?? 0, staffName: a.lastReconciled.staffName ?? "A former staff member" } : null,
    })),
  }
}

/** Active accounts, oldest first. */
export async function getFloat(): Promise<FloatView> {
  return toFloat(await staffData<FloatDto>("/admin/float"))
}

/** 50 entries per page, newest first. */
export async function getLedger(page: number) {
  const safe = Number.isSafeInteger(page) && page > 0 ? Math.min(page, 100_000) : 1
  const d = await staffData<LedgerDto>(`/admin/float/ledger?page=${safe}`)
  return { ...d, entries: d.entries.map((e) => ({ ...e, at: toMs(e.at) ?? 0 })) }
}

/** Sold out on the shop follows the float, so refresh the package list after a change. */
function stockChanged() {
  updateTag(PACKAGES_TAG)
}

export async function addFloatAccount(label: string): Promise<"ok" | "duplicate" | "unavailable"> {
  const res = await staffAction<FloatDto>("/admin/float/accounts", { method: "POST", body: { label } })
  if (res.ok) return "ok"
  return res.error === "duplicate" ? "duplicate" : "unavailable"
}

export async function recordTopUp(
  accountId: string,
  units: number,
  source: TopUpSource,
  reference: string,
  costKobo: number | null
): Promise<"ok" | "not_found" | "invalid" | "unavailable"> {
  const res = await staffAction<FloatDto>(`/admin/float/accounts/${encodeURIComponent(accountId)}/topups`, {
    method: "POST",
    body: { units, source, reference, costKobo },
  })
  if (res.ok) {
    stockChanged()
    return "ok"
  }
  if (res.error === "not_found") return "not_found"
  return res.error === "validation_failed" ? "invalid" : "unavailable"
}

export type ReconcileResult = "ok" | "not_found" | "changed" | "reason_needed" | "unavailable"

/** Records what the game shows; a difference (with a reason) is booked as an adjustment. */
export async function reconcile(accountId: string, counted: number, expectedBalance: number, reason: string): Promise<ReconcileResult> {
  const res = await staffAction<FloatDto>(`/admin/float/accounts/${encodeURIComponent(accountId)}/counts`, {
    method: "POST",
    body: { counted, expectedBalance, reason: reason || null },
  })
  if (res.ok) {
    stockChanged()
    return "ok"
  }
  if (res.error === "not_found" || res.error === "changed" || res.error === "reason_needed") return res.error
  return "unavailable"
}
