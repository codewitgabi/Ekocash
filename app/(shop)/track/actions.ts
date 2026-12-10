"use server"

import { EMAIL_ERROR, isEmail, normaliseEmail } from "@/lib/email"
import { isOrderRef, normaliseOrderRef, ORDER_REF_ERROR } from "@/lib/order-ref"
import { requestOrderLink } from "@/lib/customer-orders"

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

  // The backend checks the security check, and answers the same whether or not the order matches.
  const token = formData.get("cf-turnstile-response")
  const result = await requestOrderLink(orderRef, email, typeof token === "string" && token ? token : null)
  if (result.ok) return { errors: {}, sentTo: email, attempt }
  switch (result.reason) {
    case "bot_check":
      return { errors: {}, formError: "We couldn't complete the security check. Wait for it to finish, then try again.", attempt }
    case "too_soon":
      return { errors: {}, formError: `We just sent a link to that email. Try again in ${result.retryInSeconds}s.`, attempt }
    default:
      return { errors: {}, formError: "We couldn't send the link just now. Try again in a minute.", attempt }
  }
}
