"use server"

import { EMAIL_ERROR, isEmail, normaliseEmail } from "@/lib/email"
import { isOrderRef, normaliseOrderRef, ORDER_REF_ERROR } from "@/lib/order-ref"
import { createTicket } from "@/lib/support"
import { SUPPORT_TOPICS, type SupportTopic } from "@/lib/support-topics"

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

  // The backend checks the security check.
  const token = formData.get("cf-turnstile-response")
  const result = await createTicket(
    { email, orderRef: orderRef || null, topic, message },
    typeof token === "string" && token ? token : null
  )
  if (result.ok) return { errors: {}, ticketId: result.ticketId, attempt }
  switch (result.reason) {
    case "bot_check":
      return { errors: {}, formError: "We couldn't complete the security check. Wait for it to finish, then send again.", attempt }
    case "too_soon":
      return {
        errors: {},
        formError: `You've sent a few messages just now. Try again in ${Math.ceil(result.retryInSeconds / 60)} min.`,
        attempt,
      }
    case "invalid": {
      const f = result.fields
      const backendErrors: SupportState["errors"] = {
        ...(f.email ? { email: EMAIL_ERROR } : {}),
        ...(f.orderRef ? { orderRef: ORDER_REF_ERROR } : {}),
        ...(f.topic ? { topic: "Pick what your message is about." } : {}),
        ...(f.message
          ? {
              message:
                f.message === "too_long" ? `Keep your message under ${MESSAGE_MAX} characters.` : "Tell us a little more so we can help.",
            }
          : {}),
      }
      return Object.keys(backendErrors).length
        ? { errors: backendErrors, attempt }
        : { errors: {}, formError: "Something in your message wasn't accepted. Check it and send again.", attempt }
    }
    case "unconfirmed":
      return {
        errors: {},
        formError:
          "We didn't hear back in time, so your message may already have reached us. Check your inbox for our confirmation email before sending it again.",
        attempt,
      }
    default:
      return { errors: {}, formError: "We couldn't send your message just now. Try again in a minute.", attempt }
  }
}
