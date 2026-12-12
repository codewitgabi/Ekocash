"use server"

import { refresh } from "next/cache"

import type { ConfirmActionState } from "@/components/admin/ConfirmActionDialog"
import { resolveItem, startCheck, type ReconResult } from "@/lib/admin/reconciliation"
import { requireStaff } from "@/lib/admin/session"

const ERRORS: Record<Exclude<ReconResult, { ok: true }>["reason"], string> = {
  not_found: "That item isn't available any more. Reload the page.",
  already_resolved: "Someone already resolved this. Reload the page to see their note.",
  already_running: "A check is already running. Reload the page in a minute to see what it found.",
  rate_limited: "A check ran a moment ago. Wait a few minutes before starting another.",
  invalid: "Write a note of up to 300 characters.",
  unavailable: "That didn't go through. Try again in a moment.",
}

function done(prev: ConfirmActionState, result: ReconResult): ConfirmActionState {
  if (!result.ok) return { error: ERRORS[result.reason], done: prev.done }
  refresh()
  return { error: null, done: prev.done + 1 }
}

export async function resolveItemAction(id: string, prev: ConfirmActionState, formData: FormData): Promise<ConfirmActionState> {
  await requireStaff(["admin"])
  const note = String(formData.get("reason") ?? "").trim()
  if (!note) return { error: "Say what you found and what you did, for the record.", done: prev.done }
  if (note.length > 300) return { error: ERRORS.invalid, done: prev.done }
  return done(prev, await resolveItem(String(id).slice(0, 64), note))
}

export async function startCheckAction(prev: ConfirmActionState): Promise<ConfirmActionState> {
  await requireStaff(["admin"])
  return done(prev, await startCheck())
}
