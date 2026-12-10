import { redirect } from "next/navigation"

import { peekSession } from "@/lib/auth/session"

import { TrackForm } from "./TrackForm"

/** Signed-in customers already see all their orders, so send them there. */
export async function TrackPanel() {
  if (await peekSession()) redirect("/account/orders")
  return <TrackForm />
}
