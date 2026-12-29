import type { AuditEntry } from "@/lib/admin/audit"
import type { AdminDelivery, DeliveryAttempt, DeliveryResolution } from "@/lib/admin/delivery-types"
import { toMs } from "@/lib/backend-time"
import { formatMoney, toCurrency } from "@/lib/money"
import type { OrderStatus } from "@/lib/order-status"
import { toDeliveryProblem, type PaymentMethod, type PublicOrder, type ReviewReason, type TransferAccount } from "@/lib/order-types"

/**
 * Staff-side order shapes from the operations API, with timestamps as
 * milliseconds. The DTO types are the backend's JSON.
 */

export type DisputeOutcome = "delivered" | "refunded" | "chargeback_lost"

export type EvidenceRef = { id: string; name: string; type: string; size: number; note: string | null; staffName: string; at: number }
export type OrderNote = { id: string; staffName: string; text: string; at: number }
export type OrderActions = {
  approve: boolean
  refund: boolean
  dispute: boolean
  note: boolean
  /** Only while the order is on hold. */
  retryDelivery: boolean
}

export type AdminOrder = PublicOrder & {
  /** Naira per cedi the order was priced at; null for naira orders. */
  exchangeRate: string | null
  transfer: TransferAccount | null
  email: string
  phone: string | null
  customer: { paidOrders: number; totalOrders: number; firstOrder: boolean }
  /**
   * What Flutterwave took. `amountKobo` is in `currency`, which differs from
   * the order's only for a payment held as wrong_currency, and can be one we
   * don't sell in, such as USD.
   */
  payment: {
    gatewayRef: string
    channel: string
    amountKobo: number
    currency: string
    verifiedAt: number
    rawEvent: Record<string, unknown> | null
  } | null
  /** null until the order is paid and passes its checks. */
  delivery: AdminDelivery | null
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

type AdminDeliveryDto = Omit<AdminDelivery, "deliveredAt" | "attempts" | "resolution"> & {
  deliveredAt: Iso | null
  attempts: (Omit<DeliveryAttempt, "at" | "hasScreenshot"> & { at: Iso; hasScreenshot?: boolean })[]
  resolution:
    | (Omit<DeliveryResolution, "at" | "staffName" | "proofImageId"> & { at: Iso; staffName: string | null; proofImageId?: string | null })
    | null
}

export type AdminOrderDto = Omit<PublicOrder, "createdAt" | "expiresAt" | "events" | "deliveryProblem" | "currency"> & {
  currency?: string
  exchangeRate?: string | null
  deliveryProblem?: { reason: string } | null
  createdAt: Iso
  expiresAt: Iso
  events: { status: OrderStatus; at: Iso }[]
  paymentMethod: PaymentMethod | null
  reviewReason: ReviewReason | null
  transfer: (Omit<TransferAccount, "expiresAt"> & { expiresAt: Iso }) | null
  email: string
  phone: string | null
  customer: AdminOrder["customer"]
  /** `currency` is missing from an older backend: the payment is then taken to be in the order's. */
  payment: (Omit<NonNullable<AdminOrder["payment"]>, "verifiedAt" | "currency"> & { verifiedAt: Iso; currency?: string }) | null
  delivery: AdminDeliveryDto | null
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
  actions: Omit<OrderActions, "retryDelivery"> & { retryDelivery?: boolean }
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
    currency: toCurrency(d.currency),
    exchangeRate: d.exchangeRate ?? null,
    createdAt: ms(d.createdAt),
    expiresAt: ms(d.expiresAt),
    events: d.events.map((e) => ({ status: e.status, at: ms(e.at) })),
    transfer: d.transfer ? { ...d.transfer, expiresAt: ms(d.transfer.expiresAt) } : null,
    payment: d.payment
      ? { ...d.payment, currency: (d.payment.currency ?? d.currency ?? "NGN").toUpperCase(), verifiedAt: ms(d.payment.verifiedAt) }
      : null,
    deliveryProblem: toDeliveryProblem(d.deliveryProblem),
    delivery: d.delivery
      ? {
          ...d.delivery,
          deliveredAt: toMs(d.delivery.deliveredAt),
          attempts: d.delivery.attempts.map((a) => ({ ...a, at: ms(a.at), hasScreenshot: a.hasScreenshot ?? false })),
          resolution: d.delivery.resolution
            ? {
                ...d.delivery.resolution,
                at: ms(d.delivery.resolution.at),
                staffName: who(d.delivery.resolution.staffName),
                proofImageId: d.delivery.resolution.proofImageId ?? null,
              }
            : null,
        }
      : null,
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
    actions: { ...d.actions, retryDelivery: d.actions.retryDelivery ?? false },
  }
}

/** What a refund sends back: what was actually paid. */
export function refundAmount(order: Pick<AdminOrder, "paidKobo" | "totalKobo">): number {
  return order.paidKobo ?? order.totalKobo
}

/** The refund amount as shown, in the order's currency: "₦6,000" or "GH₵55.00". */
export function refundText(order: Pick<AdminOrder, "paidKobo" | "totalKobo" | "currency">): string {
  return formatMoney(refundAmount(order), order.currency)
}
