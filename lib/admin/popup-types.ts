/** Pop-ups the game agent meets and the rules admins write for them. Shared by the server and the console. */

export const POPUP_CLASSES = [
  { value: "SAFE_TO_DISMISS", label: "Safe to close" },
  { value: "INFORMATIONAL", label: "Information only" },
  { value: "REQUIRES_USER_ATTENTION", label: "Needs a person" },
  { value: "SECURITY_RELATED", label: "Security" },
  { value: "TRANSACTION_RELATED", label: "Transaction" },
] as const

export const POPUP_ORIGINS = [
  { value: "dom", label: "On the page" },
  { value: "native_dialog", label: "A browser dialog" },
  { value: "page", label: "A new tab" },
] as const

/** A pop-up the agent met while sending. Text and HTML arrive redacted. */
export type Popup = {
  id: string
  signature: string
  /** The backend may add classes and origins; unknown ones show as they are. */
  classification: string | null
  origin: string
  kind: string | null
  /** The rule that matched it when it was last seen; null when none did. */
  rule: string | null
  reason: string | null
  text: string | null
  buttons: string[]
  role: string | null
  ariaLabel: string | null
  dataSlot: string | null
  blocking: boolean
  outerHtml: string | null
  hasScreenshot: boolean
  firstSeen: number
  lastSeen: number
  seenCount: number
}

export type PopupList = { items: Popup[]; page: number; pageSize: number; total: number }

/** A rule in the agent's own format, which the API passes through: the keys stay snake_case. */
export type PopupRuleBody = {
  name: string
  classification: string
  description?: string
  text_any?: string[]
  text_all?: string[]
  buttons_any?: string[]
  roles?: string[]
  data_slot?: string | null
  origins?: string[]
  plan?: string[]
  allow_sensitive?: boolean
  requires_setting?: string | null
}

export type PopupRule = {
  id: string
  name: string
  rule: PopupRuleBody
  active: boolean
  updatedByName: string | null
  updatedAt: number
}

export const RULE_NAME_MAX = 80

export function popupClassLabel(value: string | null): string {
  return POPUP_CLASSES.find((c) => c.value === value)?.label ?? value ?? "Not classified"
}

export function popupOriginLabel(value: string): string {
  return POPUP_ORIGINS.find((o) => o.value === value)?.label ?? value
}

/** The agent never closes these on an ordinary rule, so the console doesn't offer to write one. */
export function isSensitive(popup: Pick<Popup, "classification">): boolean {
  return popup.classification === "SECURITY_RELATED" || popup.classification === "TRANSACTION_RELATED"
}

const STEP_LABELS: Record<string, string> = {
  close_button: "Press its X",
  neutral: "Press Close, Not now or a similar button",
  backdrop: "Click outside it",
  escape: "Press Escape",
  accept: "Accept the browser dialog",
  dismiss: "Dismiss the browser dialog",
  close_page: "Close the tab",
}

/** "button:Not now" → "Press “Not now”"; a step the console doesn't know shows as it is. */
export function planStepLabel(step: string): string {
  if (step.startsWith("button:")) return `Press “${step.slice("button:".length).trim()}”`
  if (/^wait:\d+$/.test(step)) return `Wait ${Number(step.slice("wait:".length)) / 1000} s`
  return STEP_LABELS[step] ?? step
}

/** Button labels that only ever close something, best first. */
const CLOSING_LABELS = [
  "not now",
  "maybe later",
  "later",
  "no thanks",
  "skip",
  "close",
  "dismiss",
  "essential only",
  "got it",
  "ok",
  "okay",
]

const PHRASE_MAX = 60

/** A phrase from the pop-up's text to recognise it by: its first sentence without redacted parts, cut at a word. */
function phraseFrom(text: string): string | null {
  const sentence = text
    .split(/[\n.!?]|\S*\*\*\*\S*/)
    .map((part) => part.trim())
    .find((part) => part.length >= 4)
  if (!sentence) return null
  return sentence.length <= PHRASE_MAX ? sentence : sentence.slice(0, PHRASE_MAX + 1).replace(/\s+\S*$/, "")
}

/** What to recognise the pop-up by: its text, or failing that a button or its data-slot. */
function matchFor(popup: Popup, phrase: string | null, closing: string | undefined): Partial<PopupRuleBody> {
  if (phrase) return { text_any: [phrase] }
  if (popup.buttons.length) return { buttons_any: [closing ?? popup.buttons[0]] }
  return popup.dataSlot ? { data_slot: popup.dataSlot } : {}
}

function planFor(popup: Popup, closing: string | undefined): string[] {
  if (popup.origin === "native_dialog") return ["dismiss"]
  if (popup.origin === "page") return ["close_page"]
  return [closing ? `button:${closing}` : "close_button"]
}

/** A starting point for a rule that closes this pop-up. The admin edits it before saving. */
export function suggestRule(popup: Popup): PopupRuleBody {
  const phrase = phraseFrom(popup.text ?? "")
  const closing = CLOSING_LABELS.map((label) => popup.buttons.find((b) => b.trim().toLowerCase() === label)).find(Boolean)
  const words = (phrase ?? popup.ariaLabel ?? "").toLowerCase().match(/[a-z0-9]+/g) ?? []
  return {
    name: words.slice(0, 4).join("_").slice(0, RULE_NAME_MAX) || `popup_${popup.signature.slice(0, 8)}`,
    classification: "SAFE_TO_DISMISS",
    ...matchFor(popup, phrase, closing),
    ...(popup.origin === "dom" ? {} : { origins: [popup.origin] }),
    plan: planFor(popup, closing),
  }
}
