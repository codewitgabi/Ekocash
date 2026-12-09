"use server"

import { EMAIL_ERROR, isEmail, normaliseEmail } from "@/lib/email"
import { isOrderRef, normaliseOrderRef, ORDER_REF_ERROR } from "@/lib/order-ref"
import { requestOrderLink } from "@/lib/track"
import { verifyTurnstile } from "@/lib/turnstile"

export type TrackState = {
  errors: { orderRef?: string; email?: string }
  formError?: string
  /** Where the link went, once sent. */
  sentTo?: string
  attempt: number
}

export async function emailOrderLink(prev: TrackState, formData: FormData): Promise<TrackState> {
  const attempt = prev.attempt + 1
  const orderRef = normaliseOrderRef(formData.get("orderRef"))
  const email = normaliseEmail(formData.get("email"))
  const errors: TrackState["errors"] = {}

  if (!isOrderRef(orderRef)) errors.orderRef = ORDER_REF_ERROR
  if (!isEmail(email)) errors.email = EMAIL_ERROR
  if (Object.keys(errors).length) return { errors, attempt }

  if (!(await verifyTurnstile(formData.get("cf-turnstile-response")))) {
    return { errors: {}, formError: "We couldn't complete the security check. Wait for it to finish, then try again.", attempt }
  }

  await requestOrderLink(orderRef, email)
  return { errors: {}, sentTo: email, attempt }
}
