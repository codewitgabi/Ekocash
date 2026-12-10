import "server-only"

import { deleteCookie, readSignedCookie, writeSignedCookie } from "@/lib/signed-cookie"

/** The username step's answers, carried to the confirm step. */
export type OrderDraft = {
  email: string
  packageId: string
  username: string
  phone: string | null
  /** Sent with POST /orders, so a double tap or retry returns the same order. */
  idempotencyKey: string
}

const COOKIE = "ek_draft"

export function getDraft() {
  return readSignedCookie<OrderDraft>(COOKIE)
}

export function saveDraft(draft: OrderDraft) {
  return writeSignedCookie(COOKIE, draft, 60 * 60)
}

export function clearDraft() {
  return deleteCookie(COOKIE)
}
