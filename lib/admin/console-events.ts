/**
 * Small browser events inside the staff console, so separate parts can talk
 * without sharing state: an alert arrived, or someone asked for the
 * notification settings. Browser only.
 */

const ALERT = "ek:staff-alert"
const OPEN_SETTINGS = "ek:open-notification-settings"

function on(name: string, listener: () => void): () => void {
  window.addEventListener(name, listener)
  return () => window.removeEventListener(name, listener)
}

export const announceAlert = () => window.dispatchEvent(new Event(ALERT))
export const onAlert = (listener: () => void) => on(ALERT, listener)

export const openNotificationSettings = () => window.dispatchEvent(new Event(OPEN_SETTINGS))
export const onOpenNotificationSettings = (listener: () => void) => on(OPEN_SETTINGS, listener)

/**
 * Orders this person just acted on. Their own approve, requeue, release or
 * fail comes back as an alert; the page already confirmed it, so the alert
 * only refreshes the counts and doesn't pop up over that confirmation.
 */
const OWN_ACTION_MS = 30_000
const ownActions = new Map<string, number>()

export function actingOn<A extends unknown[], R>(ref: string, action: (...args: A) => Promise<R>): (...args: A) => Promise<R> {
  return (...args) => {
    const now = Date.now()
    for (const [key, at] of ownActions) if (now - at > OWN_ACTION_MS) ownActions.delete(key)
    ownActions.set(ref, now)
    return action(...args)
  }
}

export function isOwnAction(ref: string): boolean {
  const at = ownActions.get(ref)
  return at !== undefined && Date.now() - at < OWN_ACTION_MS
}
