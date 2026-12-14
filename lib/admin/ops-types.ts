import type { AuditEntry } from "@/lib/admin/audit"
import { toMs } from "@/lib/backend-time"
import type { OrderStatus } from "@/lib/order-status"
import type { PaymentMethod, PublicOrder, ReviewReason, TransferAccount } from "@/lib/order-types"

/**
 * Staff-side order shapes from the operations API, with timestamps as
 * milliseconds. The DTO types are the backend's JSON.
 */

export type FailReasonCode = "username_not_found" | "cannot_receive" | "not_enough_float" | "game_unavailable" | "other"
export type DisputeOutcome = "delivered" | "refunded" | "chargeback_lost"

export type EvidenceRef = { id: string; name: string; type: string; size: number; note: string | null; staffName: string; at: number }
export type OrderNote = { id: string; staffName: string; text: string; at: number }
export type OrderActions = { approve: boolean; requeue: boolean; refund: boolean; dispute: boolean; note: boolean }

export type AdminOrder = PublicOrder & {
  transfer: TransferAccount | null
  /** Masked for operators ("ad•••@gmail.com"). */
  email: string
  /** null for operators. */
  phone: string | null
  customer: { paidOrders: number; totalOrders: number; firstOrder: boolean }
  payment: { gatewayRef: string; channel: string; amountKobo: number; verifiedAt: number; rawEvent: Record<string, unknown> | null } | null
  claim: { staffId: string; staffName: string; at: number } | null
  delivery: { staffName: string; at: number; unitsSent: number | null; proofRef: string | null; proofImageId: string | null } | null
  failure: { staffName: string; at: number; reason: FailReasonCode; note: string | null } | null
  sendFrom: string | null
  refund: {
    amountKobo: number
    reason: string
    staffName: string
    requestedAt: number
    gatewayRef: string | null
    completedAt: number | null
    /** Why Flutterwave refused it; staff then refund by hand and record it. */
    error: string | null
  } | null
  dispute: {
    reason: string
    staffName: string
    at: number
    outcome: { result: DisputeOutcome; note: string | null; staffName: string; at: number } | null
  } | null
  evidence: EvidenceRef[]
  notes: OrderNote[]
  /** This order's audit entries, newest first ([] in refund lists). */
  audit: AuditEntry[]
  actions: OrderActions
}

// Backend JSON, with ISO timestamps

type Iso = string
type StaffRefDto = { id: string; name: string }

export type AuditDto = {
  id: string
  at: Iso
  actor: StaffRefDto | null
  action: string
  summary: string
  orderRef: string | null
  detail: Record<string, unknown> | null
}

export type AdminOrderDto = Omit<PublicOrder, "createdAt" | "expiresAt" | "events"> & {
  createdAt: Iso
  expiresAt: Iso
  events: { status: OrderStatus; at: Iso }[]
  paymentMethod: PaymentMethod | null
  reviewReason: ReviewReason | null
  transfer: (Omit<TransferAccount, "expiresAt"> & { expiresAt: Iso }) | null
  email: string
  phone: string | null
  customer: AdminOrder["customer"]
  payment: (Omit<NonNullable<AdminOrder["payment"]>, "verifiedAt"> & { verifiedAt: Iso }) | null
  claim: { staffId: string; staffName: string | null; at: Iso } | null
  delivery: { staffName: string | null; at: Iso; unitsSent: number | null; proofRef: string | null; proofImageId: string | null } | null
  failure: { staffName: string | null; at: Iso; reason: FailReasonCode; note: string | null } | null
  sendFrom: string | null
  refund:
    | (Omit<NonNullable<AdminOrder["refund"]>, "requestedAt" | "completedAt" | "error"> & {
        requestedAt: Iso
        completedAt: Iso | null
        error?: string | null
      })
    | null
  dispute: {
    reason: string
    staffName: string
    at: Iso
    outcome: { result: DisputeOutcome; note: string | null; staffName: string | null; at: Iso } | null
  } | null
  evidence: (Omit<EvidenceRef, "at"> & { at: Iso })[]
  notes: (Omit<OrderNote, "at"> & { at: Iso })[]
  audit?: AuditDto[]
  actions: OrderActions
}

const ms = (iso: Iso) => toMs(iso) ?? 0
/** A missing staff name (an account since removed) reads as this. */
const who = (name: string | null | undefined) => name ?? "A former staff member"

export function toAudit(dto: AuditDto): AuditEntry {
  return { ...dto, at: ms(dto.at) }
}

export function toAdminOrder(d: AdminOrderDto): AdminOrder {
  return {
    ...d,
    createdAt: ms(d.createdAt),
    expiresAt: ms(d.expiresAt),
    events: d.events.map((e) => ({ status: e.status, at: ms(e.at) })),
    transfer: d.transfer ? { ...d.transfer, expiresAt: ms(d.transfer.expiresAt) } : null,
    payment: d.payment ? { ...d.payment, verifiedAt: ms(d.payment.verifiedAt) } : null,
    claim: d.claim ? { ...d.claim, staffName: who(d.claim.staffName), at: ms(d.claim.at) } : null,
    delivery: d.delivery ? { ...d.delivery, staffName: who(d.delivery.staffName), at: ms(d.delivery.at) } : null,
    failure: d.failure ? { ...d.failure, staffName: who(d.failure.staffName), at: ms(d.failure.at) } : null,
    refund: d.refund
      ? { ...d.refund, requestedAt: ms(d.refund.requestedAt), completedAt: toMs(d.refund.completedAt), error: d.refund.error ?? null }
      : null,
    dispute: d.dispute
      ? {
          ...d.dispute,
          at: ms(d.dispute.at),
          outcome: d.dispute.outcome
            ? { ...d.dispute.outcome, staffName: who(d.dispute.outcome.staffName), at: ms(d.dispute.outcome.at) }
            : null,
        }
      : null,
    evidence: d.evidence.map((e) => ({ ...e, at: ms(e.at) })),
    notes: d.notes.map((n) => ({ ...n, at: ms(n.at) })),
    audit: (d.audit ?? []).map(toAudit),
  }
}

/** What a refund sends back: what was actually paid. */
export function refundAmount(order: Pick<AdminOrder, "paidKobo" | "totalKobo">): number {
  return order.paidKobo ?? order.totalKobo
}
