/**
 * Browser side of staff push notifications: the service worker, this
 * device's subscription, and keeping the backend in step. Browser only.
 */

export const SW_URL = "/admin/sw.js"
export const SW_SCOPE = "/admin/"

export type PushSupport = "supported" | "unsupported" | "needs-install"

/** iPhone and iPad only allow push for a site added to the Home Screen. */
export function pushSupport(): PushSupport {
  if (typeof window === "undefined") return "unsupported"
  const ok = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window
  if (ok) return "supported"
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  const installed = window.matchMedia?.("(display-mode: standalone)").matches
  return ios && !installed ? "needs-install" : "unsupported"
}

export async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (pushSupport() !== "supported") return null
  try {
    return await navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE, updateViaCache: "none" })
  } catch (error) {
    console.error("[alerts] service worker didn't register", error)
    return null
  }
}

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const padded = (base64url + "=".repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/")
  const raw = atob(padded)
  const bytes = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}

function sameKey(sub: PushSubscription, key: string): boolean {
  const current = sub.options.applicationServerKey
  if (!current) return false
  const a = new Uint8Array(current)
  const b = keyBytes(key)
  return a.length === b.length && a.every((v, i) => v === b[i])
}

async function call(method: "GET" | "PUT" | "DELETE", body?: unknown): Promise<Response | null> {
  try {
    return await fetch("/admin/push", {
      method,
      credentials: "same-origin",
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    return null
  }
}

async function publicKey(): Promise<string | null> {
  const res = await call("GET")
  if (!res?.ok) return null
  return ((await res.json().catch(() => null)) as { vapidPublicKey?: string } | null)?.vapidPublicKey ?? null
}

/** The backend's current key, or the status it refused with (422: a push service it won't send to). */
async function save(sub: PushSubscription, replaces: string | null = null): Promise<{ key: string | null } | { refused: number }> {
  const res = await call("PUT", { ...sub.toJSON(), replaces })
  if (!res?.ok) return { refused: res?.status ?? 0 }
  return { key: ((await res.json().catch(() => null)) as { vapidPublicKey?: string } | null)?.vapidPublicKey ?? null }
}

/** unavailable: the backend has no push yet. failed: the browser couldn't reach its push service. */
export type EnableResult = "on" | "dismissed" | "denied" | "unavailable" | "failed" | "unsupported"

/** Asks permission (must follow a click), subscribes this device and tells the backend. */
export async function enablePush(): Promise<EnableResult> {
  const reg = await registration()
  if (!reg) return "unsupported"
  const permission = await Notification.requestPermission()
  if (permission === "default") return "dismissed"
  if (permission !== "granted") return "denied"
  const key = await publicKey()
  if (!key) return "unavailable"
  let sub: PushSubscription | null
  try {
    sub = await reg.pushManager.getSubscription()
    if (sub && !sameKey(sub, key)) {
      await sub.unsubscribe()
      sub = null
    }
    sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) })
  } catch (error) {
    console.error("[alerts] subscribing failed", error)
    return "failed"
  }
  const saved = await save(sub)
  if ("key" in saved) return "on"
  // The backend didn't keep it: don't leave a subscription nobody sends to.
  await sub.unsubscribe().catch(() => undefined)
  return saved.refused === 422 ? "unsupported" : "unavailable"
}

/** Turns push off on this device: the browser forgets it and so does the backend. */
export async function disablePush(): Promise<void> {
  const reg = await navigator.serviceWorker?.getRegistration(SW_SCOPE).catch(() => undefined)
  const sub = await reg?.pushManager.getSubscription().catch(() => null)
  if (!sub) return
  await call("DELETE", { endpoint: sub.endpoint })
  await sub.unsubscribe().catch(() => undefined)
}

/** Whether this device currently gets push alerts. */
export async function pushIsOn(): Promise<boolean> {
  if (pushSupport() !== "supported" || Notification.permission !== "granted") return false
  const reg = await navigator.serviceWorker.getRegistration(SW_SCOPE).catch(() => undefined)
  return Boolean(await reg?.pushManager.getSubscription().catch(() => null))
}

/**
 * On every console load: registers the worker (so updates arrive) and, if
 * this device is subscribed, saves it again. A subscription made with an old
 * key is replaced.
 */
export async function syncPush(): Promise<void> {
  const reg = await registration()
  if (!reg || Notification.permission !== "granted") return
  const sub = await reg.pushManager.getSubscription().catch(() => null)
  if (!sub) return
  const saved = await save(sub)
  const key = "key" in saved ? saved.key : null
  if (!key || sameKey(sub, key)) return
  try {
    const fresh = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) }).catch(async () => {
      await sub.unsubscribe()
      return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) })
    })
    await save(fresh, fresh.endpoint === sub.endpoint ? null : sub.endpoint)
  } catch (error) {
    console.error("[alerts] renewing the subscription failed", error)
  }
}
