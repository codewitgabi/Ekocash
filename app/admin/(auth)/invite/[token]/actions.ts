"use server"

import { redirect } from "next/navigation"

import { acceptInvite } from "@/lib/admin/staff-admin"

export type AcceptState = { error: string | null; field?: "password" | "confirm" }

const REASONS = {
  invalid: "This invite link doesn't work. Ask an admin for a new one.",
  used: "This invite was already used. Sign in instead.",
  expired: "This invite has expired. Ask an admin for a new link.",
  already_staff: "You already have a staff account. Sign in instead.",
} as const

export async function acceptInviteAction(token: string, _prev: AcceptState, formData: FormData): Promise<AcceptState> {
  const password = String(formData.get("password") ?? "")
  const confirm = String(formData.get("confirm") ?? "")
  if (password !== confirm) return { error: "The two passwords don't match.", field: "confirm" }

  const result = await acceptInvite(token, password)
  if (result.ok) redirect("/admin/login?reason=invited")
  if (result.reason === "weak") return { error: result.problem ?? "Choose a stronger password.", field: "password" }
  return { error: REASONS[result.reason] }
}
