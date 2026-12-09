import "server-only"

import { createHmac, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"

/**
 * Tamper-proof cookies: the value is JSON plus an HMAC signature. Signed,
 * not encrypted, so the browser can read it: store ids, emails and flags,
 * never secrets.
 */

const DEV_SECRET = "development-only-secret"

function secret(): string {
  const value = process.env.SESSION_SECRET
  if (value) return value
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be set in production.")
  }
  return DEV_SECRET
}

export function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url")
}

export async function readSignedCookie<T>(name: string): Promise<T | null> {
  const raw = (await cookies()).get(name)?.value
  if (!raw) return null

  const dot = raw.lastIndexOf(".")
  if (dot < 0) return null
  const payload = raw.slice(0, dot)
  const given = Buffer.from(raw.slice(dot + 1))
  const expected = Buffer.from(sign(payload))
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null

  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as T
  } catch {
    return null
  }
}

/** Narrows where a cookie is sent. Defaults: the whole site, SameSite=Lax. */
export type CookieScope = { path?: string; sameSite?: "lax" | "strict" }

export async function writeSignedCookie(name: string, value: unknown, maxAgeSeconds: number, scope: CookieScope = {}) {
  const payload = Buffer.from(JSON.stringify(value)).toString("base64url")
  ;(await cookies()).set(name, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: scope.sameSite ?? "lax",
    secure: process.env.NODE_ENV === "production",
    path: scope.path ?? "/",
    maxAge: maxAgeSeconds,
  })
}

export async function deleteCookie(name: string, scope: Pick<CookieScope, "path"> = {}) {
  ;(await cookies()).delete({ name, path: scope.path ?? "/" })
}
