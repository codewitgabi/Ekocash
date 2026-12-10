"use server"

import { refresh } from "next/cache"
import { redirect } from "next/navigation"

import { endStaffSession, requireStaff } from "@/lib/admin/session"
import { closeShop as postClose, openShop } from "@/lib/admin/settings"

/** Ends the staff session; the backend records the sign-out. */
export async function signOut() {
  await endStaffSession()
  redirect("/admin/login")
}

export type CloseShopState = { error: string | null; field?: "reopens"; reopens?: string; ordering?: "queue" | "block" }

const REOPENS_MAX = 60

/** Admin only. Closes the shop until reopened; ordering either queues or stops. */
export async function closeShop(_prev: CloseShopState, formData: FormData): Promise<CloseShopState> {
  await requireStaff(["admin"])
  const reopensLabel = String(formData.get("reopens") ?? "").trim().replace(/\s+/g, " ")
  const ordering = formData.get("ordering") === "block" ? "block" : "queue"

  if (!reopensLabel) return { error: "Say when you'll reopen, like “Monday at 9am”.", field: "reopens", ordering }
  if (reopensLabel.length > REOPENS_MAX) {
    return { error: `Keep it under ${REOPENS_MAX} characters.`, field: "reopens", reopens: reopensLabel, ordering }
  }

  // The backend records it in the audit log.
  const result = await postClose({ reopensLabel, ordering })
  if (!result.ok) return { error: "That didn't go through. Try again in a moment.", reopens: reopensLabel, ordering }
  refresh()
  return { error: null }
}

/** Admin only. */
export async function reopenShop() {
  await requireStaff(["admin"])
  await openShop()
  refresh()
}
