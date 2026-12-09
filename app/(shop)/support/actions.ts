"use server"

import { EMAIL_ERROR, isEmail, normaliseEmail } from "@/lib/email"
import { isOrderRef, normaliseOrderRef, ORDER_REF_ERROR } from "@/lib/order-ref"
import { createTicket } from "@/lib/support"
import { SUPPORT_TOPICS, type SupportTopic } from "@/lib/support-topics"
import { verifyTurnstile } from "@/lib/turnstile"

export type SupportField = "email" | "orderRef" | "topic" | "message"

export type SupportState = {
  errors: Partial<Record<SupportField, string>>
  formError?: string
  ticketId?: string
  /** Changes on every submit, so the security check can reset. */
  attempt: number
}

const MESSAGE_MIN = 10
const MESSAGE_MAX = 2000

export async function sendSupportMessage(prev: SupportState, formData: FormData): Promise<SupportState> {
  const attempt = prev.attempt + 1
  const email = normaliseEmail(formData.get("email"))
  const orderRef = normaliseOrderRef(formData.get("orderRef"))
  const topic = String(formData.get("topic") ?? "") as SupportTopic
  const message = String(formData.get("message") ?? "").trim()
  const errors: SupportState["errors"] = {}

  if (!isEmail(email)) errors.email = EMAIL_ERROR
  if (orderRef && !isOrderRef(orderRef)) errors.orderRef = ORDER_REF_ERROR
  if (!SUPPORT_TOPICS.includes(topic)) errors.topic = "Pick what your message is about."
  if (message.length < MESSAGE_MIN) errors.message = "Tell us a little more so we can help."
  else if (message.length > MESSAGE_MAX) errors.message = `Keep your message under ${MESSAGE_MAX} characters.`
  if (Object.keys(errors).length) return { errors, attempt }

  if (!(await verifyTurnstile(formData.get("cf-turnstile-response")))) {
    return { errors: {}, formError: "We couldn't complete the security check. Wait for it to finish, then send again.", attempt }
  }

  const ticket = createTicket({ email, orderRef: orderRef || null, topic, message })
  return { errors: {}, ticketId: ticket.id, attempt }
}
