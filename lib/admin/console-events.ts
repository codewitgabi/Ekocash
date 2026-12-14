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
