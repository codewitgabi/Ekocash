"use server"

import { updateTag } from "next/cache"
import { redirect } from "next/navigation"

import { recordAudit } from "@/lib/admin/audit"
import { endStaffSession, getStaff, requireStaff } from "@/lib/admin/session"
import { SETTINGS_TAG, changeSiteSettings, getSiteSettings } from "@/lib/settings"

export async function signOut() {
  const staff = await getStaff()
  if (staff) recordAudit({ actor: { id: staff.id, name: staff.name }, action: "staff.sign_out", summary: "Signed out" })
  await endStaffSession()
  redirect("/admin/login")
}

export type CloseShopState = { error: string | null; field?: "reopens"; reopens?: string; ordering?: "queue" | "block" }

const REOPENS_MAX = 60

/** Admin only. Closes the shop until reopened; ordering either queues or stops. */
export async function closeShop(_prev: CloseShopState, formData: FormData): Promise<CloseShopState> {
  const staff = await requireStaff(["admin"])
  const reopensLabel = String(formData.get("reopens") ?? "").trim().replace(/\s+/g, " ")
  const ordering = formData.get("ordering") === "block" ? "block" : "queue"

  if (!reopensLabel) return { error: "Say when you'll reopen, like “Monday at 9am”.", field: "reopens", ordering }
  if (reopensLabel.length > REOPENS_MAX) {
    return { error: `Keep it under ${REOPENS_MAX} characters.`, field: "reopens", reopens: reopensLabel, ordering }
  }

  changeSiteSettings({ closure: { reopensLabel, ordering } })
  updateTag(SETTINGS_TAG)
  recordAudit({
    actor: { id: staff.id, name: staff.name },
    action: "shop.closed",
    summary: `Closed the shop until ${reopensLabel} (${ordering === "block" ? "new orders stopped" : "orders queue"})`,
  })
  return { error: null }
}

/** Admin only. */
export async function reopenShop() {
  const staff = await requireStaff(["admin"])
  if (!(await getSiteSettings()).closure) return
  changeSiteSettings({ closure: null })
  updateTag(SETTINGS_TAG)
  recordAudit({ actor: { id: staff.id, name: staff.name }, action: "shop.opened", summary: "Reopened the shop" })
}
