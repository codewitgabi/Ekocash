"use server"

import { refresh } from "next/cache"

import type { ConfirmActionState } from "@/components/admin/ConfirmActionDialog"
import { ROLE_LABELS, type StaffRole } from "@/lib/admin/roles"
import { requireStaff } from "@/lib/admin/session"
import {
  changeRole,
  inviteStaff,
  renewInvite,
  resetTwoFactor,
  revokeInvite,
  setActive,
  type InviteResult,
  type StaffChange,
} from "@/lib/admin/staff-admin"
import { isEmail } from "@/lib/email"

const ROLES = Object.keys(ROLE_LABELS) as StaffRole[]

const CHANGE_ERRORS: Record<Exclude<StaffChange, { ok: true }>["reason"], string> = {
  not_found: "That account doesn't exist any more. Reload the page.",
  cannot_change_self: "You can't change your own access. Ask another admin.",
  last_admin: "There has to be at least one active admin. Make someone else an admin first.",
  unchanged: "Nothing to change.",
  forbidden: "Only admins can change staff accounts.",
}

async function run(prev: ConfirmActionState, change: () => Promise<StaffChange>): Promise<ConfirmActionState> {
  await requireStaff(["admin"])
  const result = await change()
  if (!result.ok) return { error: CHANGE_ERRORS[result.reason], done: prev.done }
  refresh()
  return { error: null, done: prev.done + 1 }
}

export async function changeRoleAction(id: string, prev: ConfirmActionState, formData: FormData) {
  const role = String(formData.get("role") ?? "") as StaffRole
  if (!ROLES.includes(role)) return { error: "Choose a role.", done: prev.done }
  return run(prev, () => changeRole(id, role))
}

export async function setActiveAction(id: string, active: boolean, prev: ConfirmActionState) {
  return run(prev, () => setActive(id, active))
}

export async function resetTwoFactorAction(id: string, prev: ConfirmActionState) {
  return run(prev, () => resetTwoFactor(id))
}

export type InviteState = {
  error: string | null
  field?: "name" | "email" | "role"
  /** The invite link, shown once to copy. */
  link: string | null
  sentTo: string | null
  /** The backend emailed the link; if false, it has to be sent by hand. */
  emailSent: boolean
}

const EMPTY: Omit<InviteState, "error"> = { link: null, sentTo: null, emailSent: false }

function linkResult(result: InviteResult): InviteState {
  if (result.ok) {
    refresh()
    return { error: null, link: result.link, sentTo: result.invite.email, emailSent: result.emailSent }
  }
  if (result.reason === "already_staff") return { ...EMPTY, error: "That email already has a staff account.", field: "email" }
  if (result.reason === "not_found") return { ...EMPTY, error: "That invite was already used or cancelled. Reload the page." }
  if ("fields" in result && result.fields.email)
    return { ...EMPTY, error: "Enter their work email, like name@company.com.", field: "email" }
  return { ...EMPTY, error: "Enter their name as colleagues know it.", field: "name" }
}

export async function inviteAction(_prev: InviteState, formData: FormData): Promise<InviteState> {
  await requireStaff(["admin"])
  const name = String(formData.get("name") ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 60)
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase()
  const role = String(formData.get("role") ?? "") as StaffRole

  if (!name) return { ...EMPTY, error: "Enter their name as colleagues know it.", field: "name" }
  if (!isEmail(email)) return { ...EMPTY, error: "Enter their work email, like name@company.com.", field: "email" }
  if (!ROLES.includes(role)) return { ...EMPTY, error: "Choose a role.", field: "role" }
  return linkResult(await inviteStaff({ name, email, role }))
}

export async function renewInviteAction(inviteId: string): Promise<InviteState> {
  await requireStaff(["admin"])
  return linkResult(await renewInvite(inviteId))
}

export async function revokeInviteAction(inviteId: string, prev: ConfirmActionState): Promise<ConfirmActionState> {
  await requireStaff(["admin"])
  if (!(await revokeInvite(inviteId))) return { error: "That invite was already used or cancelled.", done: prev.done }
  refresh()
  return { error: null, done: prev.done + 1 }
}
