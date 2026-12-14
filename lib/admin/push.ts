import "server-only"

import { staffApi } from "@/lib/admin/api"

/**
 * Push notifications for staff devices (STAFF_ALERTS_API_HANDOFF.md). The
 * backend keeps the VAPID keys and sends every push; this only passes a
 * device's subscription on.
 */

export type PushSubscriptionInput = {
  endpoint: string
  expirationTime: number | null
  keys: { p256dh: string; auth: string }
  /** An endpoint the browser swapped out, to delete. */
  replaces: string | null
}

const B64URL = /^[A-Za-z0-9_-]+$/

/** Shape check only; the backend decides which push services it will send to. */
export function readSubscription(value: unknown): PushSubscriptionInput | null {
  if (!value || typeof value !== "object") return null
  const v = value as Record<string, unknown>
  const keys = (v.keys ?? {}) as Record<string, unknown>
  const endpoint = typeof v.endpoint === "string" ? v.endpoint : ""
  const replaces = typeof v.replaces === "string" && v.replaces.startsWith("https://") ? v.replaces.slice(0, 1024) : null
  if (!endpoint.startsWith("https://") || endpoint.length > 1024) return null
  if (typeof keys.p256dh !== "string" || typeof keys.auth !== "string") return null
  if (!B64URL.test(keys.p256dh) || !B64URL.test(keys.auth) || keys.p256dh.length > 200 || keys.auth.length > 100) return null
  const expirationTime = typeof v.expirationTime === "number" && Number.isFinite(v.expirationTime) ? v.expirationTime : null
  return { endpoint, expirationTime, keys: { p256dh: keys.p256dh, auth: keys.auth }, replaces }
}

/** The public key devices subscribe with, or null while push isn't available. */
export async function pushPublicKey(): Promise<{ status: number; key: string | null }> {
  const res = await staffApi<{ vapidPublicKey: string }>("/admin/push/config")
  return res.ok ? { status: 200, key: res.data.vapidPublicKey } : { status: res.status, key: null }
}

export async function savePushSubscription(sub: PushSubscriptionInput) {
  return staffApi<{ vapidPublicKey: string }>("/admin/push/subscriptions", { method: "PUT", body: sub })
}

export async function removePushSubscription(endpoint: string) {
  return staffApi<void>("/admin/push/subscriptions", { method: "DELETE", body: { endpoint } })
}

export type TestPushResult = { ok: true; devices: number } | { ok: false; reason: "rate_limited" | "not_set_up" | "unavailable" }

export async function sendTestPush(): Promise<TestPushResult> {
  const res = await staffApi<{ devices: number }>("/admin/push/test", { method: "POST" })
  if (res.ok) return { ok: true, devices: res.data.devices }
  if (res.status === 429 || res.error === "rate_limited") return { ok: false, reason: "rate_limited" }
  if (res.error === "push_unavailable") return { ok: false, reason: "not_set_up" }
  return { ok: false, reason: "unavailable" }
}
