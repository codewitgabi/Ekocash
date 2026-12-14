"use server"

import { refresh } from "next/cache"
import { redirect } from "next/navigation"

import type { ConfirmActionState } from "@/components/admin/ConfirmActionDialog"
import { pauseDelivery, resumeDelivery, type ControlResult } from "@/lib/admin/delivery"
import { PAUSE_REASON_MAX, RESUME_REASON_MIN } from "@/lib/admin/delivery-types"
import { sendTestPush } from "@/lib/admin/push"
import { endStaffSession, requireStaff } from "@/lib/admin/session"

/** Ends the staff session; the backend records the sign-out. */
export async function signOut() {
  await endStaffSession()
  redirect("/admin/login")
}

function reasonFrom(formData: FormData): string {
  return String(formData.get("reason") ?? "")
    .trim()
    .replace(/\s+/g, " ")
}

function controlDone(prev: ConfirmActionState, result: ControlResult, already: string): ConfirmActionState {
  // Either way the page should show the state as it is now.
  refresh()
  if (result.ok) return { error: null, done: prev.done + 1 }
  if (result.reason === "already") return { error: already, done: prev.done }
  if (result.reason === "invalid") return { error: "Check the reason and try again.", done: prev.done }
  return { error: "That didn't go through. Try again in a moment.", done: prev.done }
}

/** Admin only. Stops automatic sends; paid orders wait until delivery resumes. The reason is optional. */
export async function pauseAutoDelivery(prev: ConfirmActionState, formData: FormData): Promise<ConfirmActionState> {
  await requireStaff(["admin"])
  const reason = reasonFrom(formData)
  if (reason.length > PAUSE_REASON_MAX) return { error: `Keep the reason under ${PAUSE_REASON_MAX} characters.`, done: prev.done }
  return controlDone(prev, await pauseDelivery(reason || null), "Delivery is already paused.")
}

/** Admin only. Starts automatic sends again; a written reason is required for the audit log. */
export async function resumeAutoDelivery(prev: ConfirmActionState, formData: FormData): Promise<ConfirmActionState> {
  await requireStaff(["admin"])
  const reason = reasonFrom(formData)
  if (reason.length < RESUME_REASON_MIN) {
    return { error: `Say why it's safe to resume (at least ${RESUME_REASON_MIN} characters).`, done: prev.done }
  }
  if (reason.length > PAUSE_REASON_MAX) return { error: `Keep the reason under ${PAUSE_REASON_MAX} characters.`, done: prev.done }
  return controlDone(prev, await resumeDelivery(reason), "Delivery is already running.")
}

export type TestAlertResult = { message: string; ok: boolean }

/** Pushes a test alert to every device the signed-in staff member turned on. */
export async function sendTestAlert(): Promise<TestAlertResult> {
  await requireStaff(["admin"])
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
