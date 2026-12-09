"use server"

import { redirect } from "next/navigation"

import { endSession } from "@/lib/auth/session"
import { clearDraft } from "@/lib/buy/draft"

/** Ends the session (and any half-finished order details), then goes home. */
export async function logOut() {
  await Promise.all([endSession(), clearDraft()])
  redirect("/")
}
