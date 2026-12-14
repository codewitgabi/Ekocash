"use server"

import {
  claimOrder,
  extendClaim,
  getQueue,
  markDelivered,
  markFailed,
  releaseClaim,
  uploadProof,
  type QueueResult,
} from "@/lib/admin/queue"
import { FAIL_REASONS, PROOF_REF_MAX, type QueueSnapshot } from "@/lib/admin/queue-types"
import { formatUnits } from "@/lib/money"
import { normaliseOrderRef } from "@/lib/order-ref"

export type QueueActionResult = { ok: boolean; error: string | null; snapshot: QueueSnapshot }

function message(result: Exclude<QueueResult, { ok: true }>): string {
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
    case "invalid_proof":
      return "That screenshot didn't upload properly. Choose it again."
    case "amount_mismatch":
      return `The amount sent must be exactly ${result.units === undefined ? "the order amount" : formatUnits(result.units)}. If you sent a different amount, mark it failed and explain.`
    case "note_needed":
      return "Say what went wrong."
    case "unavailable":
      return "That didn't go through. Try again in a moment."
  }
}

/** The action's own snapshot, or a fresh one after an error so the board stays current. */
async function respond(result: QueueResult): Promise<QueueActionResult> {
  if (result.ok) return { ok: true, error: null, snapshot: result.snapshot }
  return { ok: false, error: message(result), snapshot: await getQueue() }
}

async function failWith(error: string): Promise<QueueActionResult> {
  return { ok: false, error, snapshot: await getQueue() }
}

/** Claim the oldest waiting order, or a specific one. */
export async function claim(ref: string | null) {
  return respond(await claimOrder(ref ? normaliseOrderRef(ref) : null))
}

export async function keepClaim(ref: string) {
  return respond(await extendClaim(normaliseOrderRef(ref)))
}

export async function release(ref: string) {
  return respond(await releaseClaim(normaliseOrderRef(ref)))
}

/** Proof (transaction ID and/or screenshot) + the amount actually sent. */
export async function deliver(formData: FormData) {
  const ref = normaliseOrderRef(String(formData.get("ref") ?? ""))
  const proofRef =
    String(formData.get("proofRef") ?? "")
      .trim()
      .slice(0, PROOF_REF_MAX) || null
  const unitsText = String(formData.get("unitsSent") ?? "").replace(/[\s,]/g, "")
  if (!/^\d+$/.test(unitsText)) return failWith("Enter the Game Naira you sent, as a whole number.")
  const image = formData.get("proofImage")

  let proofImageId: string | null = null
  if (image instanceof File && image.size > 0) {
    const saved = await uploadProof(ref, image)
    if (!saved.ok) {
      const error =
        saved.reason === "too_large"
          ? "That screenshot is too big. Try a smaller one."
          : saved.reason === "wrong_type"
            ? "The screenshot must be a PNG, JPEG or WebP image."
            : saved.reason === "unavailable"
              ? "The screenshot didn't upload. Try again, or use the transaction ID."
              : "This order isn't yours to finish."
      return failWith(error)
    }
    proofImageId = saved.id
  }

  return respond(await markDelivered(ref, { proofRef, proofImageId, unitsSent: Number(unitsText) }))
}

export async function fail(formData: FormData) {
  const ref = normaliseOrderRef(String(formData.get("ref") ?? ""))
  const reason = FAIL_REASONS.find((r) => r.value === formData.get("reason"))
  const note =
    String(formData.get("note") ?? "")
      .trim()
      .slice(0, 300) || null
  if (!reason) return failWith("Pick what went wrong.")
  return respond(await markFailed(ref, reason.value, note))
}
