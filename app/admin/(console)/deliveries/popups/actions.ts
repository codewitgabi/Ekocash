"use server"

import { refresh } from "next/cache"

import type { ConfirmActionState } from "@/components/admin/ConfirmActionDialog"
import { POPUP_CLASSES, RULE_NAME_MAX, type PopupRuleBody } from "@/lib/admin/popup-types"
import { deletePopupRule, savePopupRule, setPopupRuleActive, type RuleResult } from "@/lib/admin/popups"
import { requireStaff } from "@/lib/admin/session"

/** `field` is the rule key at fault, when one is. */
export type RuleFormState = { error: string | null; field?: string; done: number }

const text = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim()

/** One entry per line; blank lines don't count. */
const lines = (formData: FormData, name: string) =>
  text(formData, name)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)

/** The rule as the agent reads it. Keys left empty are left out. */
function ruleFrom(formData: FormData): PopupRuleBody {
  const rule: PopupRuleBody = { name: text(formData, "name"), classification: text(formData, "classification") }
  const description = text(formData, "description")
  const dataSlot = text(formData, "data_slot")
  const origins = formData.getAll("origins").map(String)
  if (description) rule.description = description
  if (dataSlot) rule.data_slot = dataSlot
  // "dom" alone is the agent's default.
  if (origins.join() !== "dom") rule.origins = origins
  for (const key of ["text_any", "text_all", "buttons_any", "roles", "plan"] as const) {
    const values = lines(formData, key)
    if (values.length) rule[key] = values
  }
  return rule
}

/** "plan: the bot never presses 'Send money'" → "The bot never presses 'Send money'." */
function explained(detail: string, field: string): string {
  const message = detail.startsWith(`${field}: `) ? detail.slice(field.length + 2) : detail
  return `${message.charAt(0).toUpperCase()}${message.slice(1)}${/[.!?]$/.test(message) ? "" : "."}`
}

function refusal(result: Exclude<RuleResult, { ok: true }>): { error: string; field?: string } {
  if (result.reason !== "invalid") {
    return {
      error: result.reason === "not_found" ? "That rule was already deleted. Reload the page." : "That didn't save. Try again in a moment.",
    }
  }
  const { field, code, detail } = result
  if (field === "name" && code === "taken") return { error: "Another rule already has that name.", field }
  if (field === "name" && code === "too_long") return { error: `Keep the name under ${RULE_NAME_MAX} characters.`, field }
  return { error: detail ? explained(detail, field) : "Check this and try again.", field: field || undefined }
}

/**
 * Admin only. Adds a rule (no id) or replaces one. `kept` holds the saved
 * rule's keys the form doesn't show, so editing never drops them.
 */
export async function saveRule(
  id: string | null,
  kept: Pick<PopupRuleBody, "allow_sensitive" | "requires_setting">,
  prev: RuleFormState,
  formData: FormData
): Promise<RuleFormState> {
  await requireStaff(["admin"])
  const rule = ruleFrom(formData)
  if (!rule.name) return { error: "Give the rule a name.", field: "name", done: prev.done }
  if (!POPUP_CLASSES.some((c) => c.value === rule.classification)) {
    return { error: "Choose what kind of pop-up it is.", field: "classification", done: prev.done }
  }
  if (rule.origins?.length === 0) return { error: "Choose at least one place it can appear.", field: "origins", done: prev.done }
  if (!rule.text_any && !rule.text_all && !rule.buttons_any && !rule.roles && !rule.data_slot) {
    return { error: "Say how to recognise it: a phrase or a button is enough.", field: "text_any", done: prev.done }
  }

  const result = await savePopupRule(id, { ...rule, ...kept }, formData.get("active") === "on")
  if (!result.ok) return { ...refusal(result), done: prev.done }
  refresh()
  return { error: null, done: prev.done + 1 }
}

/** Admin only. Turns a rule on or off; the message to show if it didn't change. */
export async function setRuleActive(id: string, active: boolean): Promise<string | null> {
  await requireStaff(["admin"])
  const result = await setPopupRuleActive(id, active)
  refresh()
  return result.ok ? null : refusal(result).error
}

/** Admin only. A rule that's already gone counts as deleted. */
export async function deleteRule(id: string, prev: ConfirmActionState): Promise<ConfirmActionState> {
  await requireStaff(["admin"])
  if ((await deletePopupRule(id)) === "unavailable") {
    return { error: "That didn't go through. Try again in a moment.", done: prev.done }
  }
  refresh()
  return { error: null, done: prev.done + 1 }
}
