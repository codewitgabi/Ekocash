import "server-only"

import { refPath, staffAction, staffApi, staffData, staffRaw } from "@/lib/admin/api"
import type { FailReason, QueueOrder, QueueSnapshot } from "@/lib/admin/queue-types"
import { toMs, type BackendResult } from "@/lib/backend"

/**
 * The delivery queue, from the backend. Every queue call returns the full
 * snapshot, so the board redraws from the response. The backend lapses
 * claims after 10 minutes.
 */

type Iso = string
type QueueOrderDto = Omit<QueueOrder, "paidAt" | "claimedAt" | "finishedAt"> & {
  paidAt: Iso | null
  claimedAt: Iso | null
  finishedAt: Iso | null
}
type SnapshotDto = Omit<QueueSnapshot, "serverNow" | "queued" | "mine" | "flagged" | "current"> & {
  serverNow: Iso
  queued: QueueOrderDto[]
  mine: QueueOrderDto[]
  flagged: QueueOrderDto[]
  current: QueueOrderDto | null
}

function toSnapshot(d: SnapshotDto): QueueSnapshot {
  const serverNow = toMs(d.serverNow) ?? Date.now()
  const order = (o: QueueOrderDto): QueueOrder => ({
    ...o,
    paidAt: toMs(o.paidAt) ?? serverNow,
    claimedAt: toMs(o.claimedAt),
    finishedAt: toMs(o.finishedAt),
  })
  return {
    ...d,
    serverNow,
    queued: d.queued.map(order),
    mine: d.mine.map(order),
    flagged: d.flagged.map(order),
    current: d.current ? order(d.current) : null,
  }
}

/** For the queue page: the snapshot, or a redirect if signed out or not allowed. */
export async function getQueue(): Promise<QueueSnapshot> {
  return toSnapshot(await staffData<SnapshotDto>("/admin/queue"))
}

/** For the feed route the board polls: the raw result, so it can answer 401/403 itself. */
export async function fetchQueue(): Promise<BackendResult<QueueSnapshot>> {
  const res = await staffApi<SnapshotDto>("/admin/queue")
  return res.ok ? { ...res, data: toSnapshot(res.data) } : res
}

export type QueueFailure =
  | "busy"
  | "empty"
  | "no_float"
  | "not_found"
  | "not_waiting"
  | "not_yours"
  | "no_proof"
  | "amount_mismatch"
  | "note_needed"
  | "invalid_proof"
  | "unavailable"

export type QueueResult =
  { ok: true; snapshot: QueueSnapshot } | { ok: false; reason: QueueFailure; claimedBy?: string | null; units?: number }

const KNOWN: QueueFailure[] = [
  "busy",
  "empty",
  "no_float",
  "not_found",
  "not_waiting",
  "not_yours",
  "no_proof",
  "amount_mismatch",
  "note_needed",
]

async function run(path: string, body?: unknown): Promise<QueueResult> {
  const res = await staffAction<SnapshotDto>(path, { method: "POST", body: body ?? {} })
  if (res.ok) return { ok: true, snapshot: toSnapshot(res.data) }
  const claimedBy = (res.claimedBy as { name?: string } | null | undefined)?.name ?? null
  if (KNOWN.includes(res.error as QueueFailure)) {
    return { ok: false, reason: res.error as QueueFailure, claimedBy, units: typeof res.units === "number" ? res.units : undefined }
  }
  if (res.error === "validation_failed" && (res.fields as Record<string, string> | undefined)?.proofImageId)
    return { ok: false, reason: "invalid_proof" }
  return { ok: false, reason: "unavailable" }
}

/** Claims `ref`, or the oldest waiting order the float can cover. */
export const claimOrder = (ref: string | null) => run("/admin/queue/claim", ref ? { ref } : {})
/** Restarts the 10 minutes, or takes back a lapsed claim. */
export const extendClaim = (ref: string) => run(`/admin/queue/${refPath(ref)}/keep`)
/** Back to the queue (admins can release anyone's claim). */
export const releaseClaim = (ref: string) => run(`/admin/queue/${refPath(ref)}/release`)

export type DeliveryInput = { proofRef: string | null; proofImageId: string | null; unitsSent: number }
export const markDelivered = (ref: string, input: DeliveryInput) => run(`/admin/queue/${refPath(ref)}/deliver`, input)
export const markFailed = (ref: string, reason: FailReason, note: string | null) =>
  run(`/admin/queue/${refPath(ref)}/fail`, { reason, note })

export type ProofUpload =
  { ok: true; id: string } | { ok: false; reason: "too_large" | "wrong_type" | "not_yours" | "not_found" | "unavailable" }

/** Uploads a delivery screenshot (already shrunk in the browser) for the order being delivered. */
export async function uploadProof(ref: string, file: File): Promise<ProofUpload> {
  const form = new FormData()
  form.append("orderRef", ref)
  form.append("file", file, file.name || "proof.webp")
  const res = await staffRaw("/admin/proofs", { method: "POST", body: form })
  if (!res) return { ok: false, reason: "unavailable" }
  const json = (await res.json().catch(() => null)) as { data?: { id: string }; error?: string } | null
  if (res.ok && json?.data?.id) return { ok: true, id: json.data.id }
  const error = json?.error
  if (error === "too_large" || error === "wrong_type" || error === "not_yours" || error === "not_found") return { ok: false, reason: error }
  return { ok: false, reason: "unavailable" }
}
