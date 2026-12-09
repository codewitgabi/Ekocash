import { redirect } from "next/navigation"

import { getSession } from "@/lib/auth/session"

import { TrackForm } from "./TrackForm"

/** Signed-in customers already see all their orders, so send them there. */
export async function TrackPanel() {
  if (await getSession()) redirect("/account/orders")
  return <TrackForm />
}
