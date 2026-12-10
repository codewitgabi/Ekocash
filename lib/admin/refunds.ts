import "server-only"

import { refPath, staffApi, staffData, staffRaw } from "@/lib/admin/api"
import { toAdminOrder, type AdminOrder, type AdminOrderDto, type DisputeOutcome } from "@/lib/admin/ops-types"

/**
 * Refunds and disputes (OPERATIONS_API_HANDOFF.md, "Refunds and disputes").
 * Flutterwave sends refunds and the backend closes them from its webhook;
 * refunds Flutterwave refuses stay pending with `refund.error`.
 */

export const OUTCOME_LABELS: Record<DisputeOutcome, string> = {
  delivered: "Customer got it: kept as delivered",
  refunded: "Refunded the customer",
  chargeback_lost: "Chargeback lost: the bank took the money back",
}

export const EVIDENCE_MAX_FILES = 10
export const EVIDENCE_MAX_BYTES = 5 * 1024 * 1024

export type RefundTab = "pending" | "refunded" | "disputed"
type RefundsDto = { orders: AdminOrderDto[]; counts: Record<RefundTab, number> }

/** One tab's orders (without their audit), and the count for every tab. */
export async function getRefunds(tab: RefundTab): Promise<{ orders: AdminOrder[]; counts: Record<RefundTab, number> }> {
  const d = await staffData<RefundsDto>(`/admin/refunds?tab=${tab}`)
  return { orders: d.orders.map(toAdminOrder), counts: d.counts }
}

/** Open disputes, for the sidebar. 0 if it can't be read (the sidebar never blocks a page). */
export async function disputeCount(): Promise<number> {
  const res = await staffApi<RefundsDto>("/admin/refunds?tab=disputed")
  return res.ok ? res.data.counts.disputed : 0
}

export type EvidenceResult = { ok: true } | { ok: false; reason: "not_allowed" | "too_many_files" | "too_large" | "wrong_type" | "invalid" | "unavailable" }

/** Attaches a dispute evidence file (screenshots already shrunk in the browser). */
export async function addEvidence(ref: string, file: File, note: string | null): Promise<EvidenceResult> {
  const form = new FormData()
  form.append("file", file, file.name || "evidence")
  if (note) form.append("note", note)
  const res = await staffRaw(`/admin/orders/${refPath(ref)}/evidence`, { method: "POST", body: form })
  if (!res) return { ok: false, reason: "unavailable" }
  if (res.ok) return { ok: true }
  const error = ((await res.json().catch(() => null)) as { error?: string } | null)?.error
  if (error === "not_allowed" || error === "too_many_files" || error === "too_large" || error === "wrong_type") return { ok: false, reason: error }
  if (error === "not_found") return { ok: false, reason: "not_allowed" }
  return { ok: false, reason: error === "validation_failed" ? "invalid" : "unavailable" }
}
