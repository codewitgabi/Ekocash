import "server-only"

import { createHash } from "node:crypto"

import { peekSession } from "@/lib/auth/session"
import { backend, EMAIL_TIMEOUT_MS } from "@/lib/backend"
import type { SupportTopic } from "@/lib/support-topics"

/**
 * Support messages (SETTINGS_API_HANDOFF.md, "Support messages"). The backend
 * checks the bot test, stores the ticket, emails the team (reply-to the
 * customer) and sends the customer an acknowledgement.
 */

export type TicketResult =
  | { ok: true; ticketId: string }
  | { ok: false; reason: "bot_check" | "unavailable" }
  /** No answer in time: the backend may still have saved it, so don't call it a failure. */
  | { ok: false; reason: "unconfirmed" }
  | { ok: false; reason: "too_soon"; retryInSeconds: number }
  | { ok: false; reason: "invalid"; fields: Partial<Record<"email" | "orderRef" | "topic" | "message", string>> }

export async function createTicket(
  input: { email: string; orderRef: string | null; topic: SupportTopic; message: string },
  turnstileToken: string | null
): Promise<TicketResult> {
  // Linked to the account when signed in; the backend ignores a stale token.
  const session = await peekSession()
  const res = await backend<{ ticketId: string }>("/support/messages", {
    method: "POST",
    token: session?.token,
    timeoutMs: EMAIL_TIMEOUT_MS,
    // The same message sent again (a retry after no answer) carries the same key, so it isn't saved twice.
    headers: { "idempotency-key": messageKey(input) },
    body: { ...input, ...(turnstileToken ? { turnstileToken } : {}) },
  })
  if (res.ok) return { ok: true, ticketId: res.data.ticketId }
  switch (res.error) {
    case "bot_check_failed":
      return { ok: false, reason: "bot_check" }
    case "too_soon":
      return { ok: false, reason: "too_soon", retryInSeconds: Number(res.retryInSeconds) || 60 }
    case "validation_failed":
      return { ok: false, reason: "invalid", fields: (res.fields ?? {}) as Record<string, string> }
    case "timeout":
      return { ok: false, reason: "unconfirmed" }
    default:
      return { ok: false, reason: "unavailable" }
  }
}

/** One key per message: the same sender, topic, order and words always give the same key. */
function messageKey(input: { email: string; orderRef: string | null; topic: string; message: string }): string {
  const text = [input.email, input.orderRef ?? "", input.topic, input.message.trim().replace(/\s+/g, " ")].join("\n")
  return `support-${createHash("sha256").update(text).digest("hex").slice(0, 40)}`
}
