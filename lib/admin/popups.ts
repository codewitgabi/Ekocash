import "server-only"

import { staffAction, staffData } from "@/lib/admin/api"
import type { Popup, PopupList, PopupRule, PopupRuleBody } from "@/lib/admin/popup-types"
import { toMs } from "@/lib/backend"

/**
 * Pop-ups the game agent met, and the rules that tell it what they are and
 * how to close them. The worker loads rule changes before its next send.
 */

type Iso = string
type PopupListDto = Omit<PopupList, "items"> & { items: (Omit<Popup, "firstSeen" | "lastSeen"> & { firstSeen: Iso; lastSeen: Iso })[] }
type RuleDto = Omit<PopupRule, "updatedAt"> & { updatedAt: Iso }

/** One page (25) of pop-ups, the latest seen first. */
export async function getPopups(page: number): Promise<PopupList> {
  const d = await staffData<PopupListDto>(`/admin/delivery/popups?page=${page}`)
  return { ...d, items: d.items.map((p) => ({ ...p, firstSeen: toMs(p.firstSeen) ?? 0, lastSeen: toMs(p.lastSeen) ?? 0 })) }
}

/** Every rule admins wrote, by name. */
export async function getPopupRules(): Promise<PopupRule[]> {
  const rules = await staffData<RuleDto[]>("/admin/delivery/popup-rules")
  return rules.map((rule) => ({ ...rule, updatedAt: toMs(rule.updatedAt) ?? 0 }))
}

export type RuleResult =
  | { ok: true }
  /** `field` is a rule key; `detail` is the agent's own explanation, when it gave one. */
  | { ok: false; reason: "invalid"; field: string; code: string; detail: string | null }
  | { ok: false; reason: "not_found" | "unavailable" }

/** Adds a rule (no id) or replaces one. */
export async function savePopupRule(id: string | null, rule: PopupRuleBody, active: boolean): Promise<RuleResult> {
  const path = id ? `/admin/delivery/popup-rules/${encodeURIComponent(id)}` : "/admin/delivery/popup-rules"
  const res = await staffAction(path, { method: id ? "PUT" : "POST", body: { rule, active } })
  if (res.ok) return { ok: true }
  if (res.error === "validation_failed") {
    const [field, code] = Object.entries((res.fields ?? {}) as Record<string, string>)[0] ?? ["", "invalid"]
    return { ok: false, reason: "invalid", field, code, detail: typeof res.reason === "string" ? res.reason : null }
  }
  return { ok: false, reason: res.error === "not_found" ? "not_found" : "unavailable" }
}

/** Turns a rule on or off, keeping the rest as it's saved now. */
export async function setPopupRuleActive(id: string, active: boolean): Promise<RuleResult> {
  const current = (await getPopupRules()).find((rule) => rule.id === id)
  return current ? savePopupRule(id, current.rule, active) : { ok: false, reason: "not_found" }
}

export async function deletePopupRule(id: string): Promise<"ok" | "not_found" | "unavailable"> {
  const res = await staffAction(`/admin/delivery/popup-rules/${encodeURIComponent(id)}`, { method: "DELETE" })
  if (res.ok) return "ok"
  return res.error === "not_found" ? "not_found" : "unavailable"
}
