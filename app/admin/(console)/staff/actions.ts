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
}

async function run(prev: ConfirmActionState, change: (actor: Awaited<ReturnType<typeof requireStaff>>) => Promise<StaffChange>): Promise<ConfirmActionState> {
  const actor = await requireStaff(["admin"])
  const result = await change(actor)
  if (!result.ok) return { error: CHANGE_ERRORS[result.reason], done: prev.done }
  refresh()
  return { error: null, done: prev.done + 1 }
}

export async function changeRoleAction(id: string, prev: ConfirmActionState, formData: FormData) {
  const role = String(formData.get("role") ?? "") as StaffRole
  if (!ROLES.includes(role)) return { error: "Choose a role.", done: prev.done }
  return run(prev, (actor) => changeRole(actor, id, role))
}

export async function setActiveAction(id: string, active: boolean, prev: ConfirmActionState) {
  return run(prev, (actor) => setActive(actor, id, active))
}

export async function resetTwoFactorAction(id: string, prev: ConfirmActionState) {
  return run(prev, (actor) => resetTwoFactor(actor, id))
}

export type InviteState = {
  error: string | null
  field?: "name" | "email" | "role"
  /** Path of the invite link, shown once to copy. */
  link: string | null
  sentTo: string | null
}

function linkResult(result: InviteResult): InviteState {
  if (!result.ok) return { error: "That email already has a staff account.", field: "email", link: null, sentTo: null }
  refresh()
  return { error: null, link: `/admin/invite/${result.token}`, sentTo: result.invite.email }
}

export async function inviteAction(_prev: InviteState, formData: FormData): Promise<InviteState> {
  const actor = await requireStaff(["admin"])
  const name = String(formData.get("name") ?? "").trim().replace(/\s+/g, " ").slice(0, 60)
  const email = String(formData.get("email") ?? "").trim().toLowerCase()
  const role = String(formData.get("role") ?? "") as StaffRole

  if (!name) return { error: "Enter their name as colleagues know it.", field: "name", link: null, sentTo: null }
  if (!isEmail(email)) return { error: "Enter their work email, like name@company.com.", field: "email", link: null, sentTo: null }
  if (!ROLES.includes(role)) return { error: "Choose a role.", field: "role", link: null, sentTo: null }
  return linkResult(await inviteStaff(actor, { name, email, role }))
}

export async function renewInviteAction(inviteId: string): Promise<InviteState> {
  const actor = await requireStaff(["admin"])
  const result = renewInvite(actor, inviteId)
  if (!result.ok && result.reason === "not_found") return { error: "That invite was already used or cancelled.", link: null, sentTo: null }
  return linkResult(result as InviteResult)
}

export async function revokeInviteAction(inviteId: string, prev: ConfirmActionState): Promise<ConfirmActionState> {
  const actor = await requireStaff(["admin"])
  if (!revokeInvite(actor, inviteId)) return { error: "That invite was already used or cancelled.", done: prev.done }
  refresh()
  return { error: null, done: prev.done + 1 }
}
