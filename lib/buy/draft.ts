import "server-only"

import { deleteCookie, readSignedCookie, writeSignedCookie } from "@/lib/signed-cookie"

/** The username step's answers, carried to the confirm step. */
export type OrderDraft = {
  email: string
  packageId: string
  username: string
  phone: string | null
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
