import "server-only"

import { peekSession } from "@/lib/auth/session"
import { backend } from "@/lib/backend"
import type { SupportTopic } from "@/lib/support-topics"

/**
 * Support messages (SETTINGS_API_HANDOFF.md, "Support messages"). The backend
 * checks the bot test, stores the ticket, emails the team (reply-to the
 * customer) and sends the customer an acknowledgement.
 */

export type TicketResult =
  | { ok: true; ticketId: string }
  | { ok: false; reason: "bot_check" | "unavailable" }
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
    default:
      return { ok: false, reason: "unavailable" }
  }
}
