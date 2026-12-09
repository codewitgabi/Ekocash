"use server"

import { saveProofImage } from "@/lib/admin/proofs"
import {
  claimOrder,
  extendClaim,
  markDelivered,
  markFailed,
  queueSnapshot,
  releaseClaim,
  type QueueResult,
} from "@/lib/admin/queue"
import { FAIL_REASONS, PROOF_REF_MAX, type QueueSnapshot } from "@/lib/admin/queue-types"
import { requireStaff } from "@/lib/admin/session"
import { normaliseOrderRef } from "@/lib/order-ref"
import { formatUnits } from "@/lib/money"

const QUEUE_ROLES = ["admin", "operator"] as const

export type QueueActionResult = { ok: boolean; error: string | null; snapshot: QueueSnapshot }

function message(result: QueueResult, units?: number): string | null {
  if (result.ok) return null
  switch (result.reason) {
    case "busy":
      return "Finish or release the order you're delivering first."
    case "empty":
      return "Nothing waiting right now."
    case "no_float":
      return "Not enough game cash in any float account for this order. Ask an admin to record a top-up."
    case "not_found":
      return "That order isn't in the queue any more."
    case "not_waiting":
      return result.claimedBy ? `${result.claimedBy} is already delivering that order.` : "That order isn't waiting any more."
    case "not_yours":
      return result.claimedBy
        ? `${result.claimedBy} claimed this order after your claim ran out. If you already sent it, tell them now.`
        : "This order isn't yours to finish."
    case "no_proof":
      return "Add the in-game transaction ID or a screenshot first."
    case "amount_mismatch":
      return `The amount sent must be exactly ${units === undefined ? "the order amount" : formatUnits(units)}. If you sent a different amount, mark it failed and explain.`
    case "note_needed":
      return "Say what went wrong."
  }
}

async function respond(run: (staff: Awaited<ReturnType<typeof requireStaff>>) => QueueResult | Promise<QueueResult>, units?: number): Promise<QueueActionResult> {
  const staff = await requireStaff([...QUEUE_ROLES])
  const result = await run(staff)
  return { ok: result.ok, error: message(result, units), snapshot: queueSnapshot(staff, Date.now()) }
}

/** Claim the oldest waiting order, or a specific one. */
export async function claim(ref: string | null) {
  return respond((staff) => claimOrder(staff, ref ? normaliseOrderRef(ref) : null))
}

export async function keepClaim(ref: string) {
  return respond((staff) => extendClaim(staff, normaliseOrderRef(ref)))
}

export async function release(ref: string) {
  return respond((staff) => releaseClaim(staff, normaliseOrderRef(ref)))
}

/** Proof (transaction ID and/or screenshot) + the amount actually sent. */
export async function deliver(formData: FormData) {
  const ref = normaliseOrderRef(String(formData.get("ref") ?? ""))
  const proofRef = String(formData.get("proofRef") ?? "").trim().slice(0, PROOF_REF_MAX) || null
  const unitsText = String(formData.get("unitsSent") ?? "").replace(/[\s,]/g, "")
  const unitsSent = /^\d+$/.test(unitsText) ? Number(unitsText) : NaN
  const image = formData.get("proofImage")
  const expectedUnits = Number(formData.get("expectedUnits"))

  let proofImageId: string | null = null
  if (image instanceof File && image.size > 0) {
    const staff = await requireStaff([...QUEUE_ROLES])
    const saved = await saveProofImage(image, ref)
    if (!saved.ok) {
      const error = saved.reason === "too_large" ? "That screenshot is too big. Try a smaller one." : "The screenshot must be a PNG, JPEG or WebP image."
      return { ok: false, error, snapshot: queueSnapshot(staff, Date.now()) }
    }
    proofImageId = saved.id
  }

  return respond((staff) => markDelivered(staff, ref, { proofRef, proofImageId, unitsSent }), Number.isFinite(expectedUnits) ? expectedUnits : undefined)
}

export async function fail(formData: FormData) {
  const ref = normaliseOrderRef(String(formData.get("ref") ?? ""))
  const reason = FAIL_REASONS.find((r) => r.value === formData.get("reason"))
  const note = String(formData.get("note") ?? "").trim().slice(0, 300) || null
  if (!reason) {
    const staff = await requireStaff([...QUEUE_ROLES])
    return { ok: false, error: "Pick what went wrong.", snapshot: queueSnapshot(staff, Date.now()) }
  }
  return respond((staff) => markFailed(staff, ref, reason.value, reason.label, note))
}
