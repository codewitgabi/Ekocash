"use server"

import { refresh } from "next/cache"
import { redirect } from "next/navigation"

import { sendTestPush } from "@/lib/admin/push"
import { endStaffSession, requireStaff } from "@/lib/admin/session"
import { closeShop as postClose, openShop } from "@/lib/admin/settings"

/** Ends the staff session; the backend records the sign-out. */
export async function signOut() {
  await endStaffSession()
  redirect("/admin/login")
}

export type CloseShopState = { error: string | null; field?: "reopens"; reopens?: string; ordering?: "queue" | "block" }

const REOPENS_MAX = 60

/** Admin only. Closes the shop until reopened; ordering either queues or stops. The backend records it. */
export async function closeShop(_prev: CloseShopState, formData: FormData): Promise<CloseShopState> {
  await requireStaff(["admin"])
  const reopensLabel = String(formData.get("reopens") ?? "")
    .trim()
    .replace(/\s+/g, " ")
  const ordering = formData.get("ordering") === "block" ? "block" : "queue"

  if (!reopensLabel) return { error: "Say when you'll reopen, like “Monday at 9am”.", field: "reopens", ordering }
  if (reopensLabel.length > REOPENS_MAX) {
    return { error: `Keep it under ${REOPENS_MAX} characters.`, field: "reopens", reopens: reopensLabel, ordering }
  }

  const result = await postClose({ reopensLabel, ordering })
  if (!result.ok) {
    const label = result.reason === "invalid" ? result.fields.reopensLabel : undefined
    if (label === "too_long")
      return { error: `Keep it under ${REOPENS_MAX} characters.`, field: "reopens", reopens: reopensLabel, ordering }
    if (label) return { error: "Say when you'll reopen, like “Monday at 9am”.", field: "reopens", reopens: reopensLabel, ordering }
    return { error: "The shop wasn't closed. Try again in a moment.", reopens: reopensLabel, ordering }
  }
  refresh()
  return { error: null }
}

/** Admin only. The error to show, or null once the shop is open. */
export async function reopenShop(): Promise<{ error: string | null }> {
  await requireStaff(["admin"])
  const result = await openShop()
  refresh()
  return { error: result.ok ? null : "The shop is still closed. Try again in a moment." }
}

export type TestAlertResult = { message: string; ok: boolean }

/** Pushes a test alert to every device the signed-in staff member turned on. */
export async function sendTestAlert(): Promise<TestAlertResult> {
  await requireStaff(["admin", "operator"])
  const result = await sendTestPush()
  if (result.ok) {
    return result.devices > 0
      ? {
          ok: true,
          message: `Test sent to ${result.devices === 1 ? "your device" : `your ${result.devices} devices`}. It should arrive in a few seconds.`,
        }
      : { ok: false, message: "No devices have notifications turned on yet." }
  }
  const messages = {
    rate_limited: "A test went out a moment ago. Try again in a minute.",
    not_set_up: "Notifications aren't available yet.",
    unavailable: "The test didn't go out. Try again in a moment.",
  }
  return { ok: false, message: messages[result.reason] }
}
