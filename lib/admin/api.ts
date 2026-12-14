import "server-only"

import { notFound, redirect } from "next/navigation"

import { ROLE_HOME } from "@/lib/admin/roles"
import { getStaff, staffToken } from "@/lib/admin/session"
import { backend, backendRaw, type BackendError, type BackendResult } from "@/lib/backend"

/**
 * Calls the backend's staff API with the signed-in staff member's token.
 * The backend enforces roles itself.
 */

type Options = { method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE"; body?: unknown }

/** One call. A missing token is reported as a 401, like an ended session. */
export async function staffApi<T>(path: string, options: Options = {}): Promise<BackendResult<T>> {
  const token = await staffToken()
  if (!token) return { ok: false, status: 401, error: "unauthorized" }
  return backend<T>(path, { ...options, token })
}

/** For files and downloads. null when signed out or the backend can't be reached. */
export async function staffRaw(path: string, init: { method?: "GET" | "POST"; body?: BodyInit } = {}): Promise<Response | null> {
  const token = await staffToken()
  if (!token) return null
  return backendRaw(path, { ...init, token })
}

/**
 * Redirects to sign-in on a 401, and to the staff member's role home on a
 * 403 "forbidden". Only call where redirects are allowed.
 */
export async function leaveIfNotAllowed(res: BackendError): Promise<void> {
  if (res.status === 401) redirect("/admin/login")
  if (res.status === 403 && res.error === "forbidden") {
    const staff = await getStaff().catch(() => null)
    redirect(staff ? ROLE_HOME[staff.role] : "/admin/login")
  }
}

export function serviceDown(res: BackendError): never {
  throw new Error(`The staff API didn't answer (${res.status} ${res.error}).`)
}

/** For pages: the data, or a redirect on a lost session or wrong role; anything else throws. */
export async function staffData<T>(path: string, options: Options = {}): Promise<T> {
  const res = await staffApi<T>(path, options)
  if (res.ok) return res.data
  await leaveIfNotAllowed(res)
  return serviceDown(res)
}

/** Like staffData, but a 404 shows the not-found page. */
export async function staffFind<T>(path: string): Promise<T> {
  const res = await staffApi<T>(path)
  if (res.ok) return res.data
  if (res.error === "not_found") notFound()
  await leaveIfNotAllowed(res)
  return serviceDown(res)
}

/** For server actions: the result to map to a message; a lost session or wrong role redirects. */
export async function staffAction<T>(path: string, options: Options = {}): Promise<BackendResult<T>> {
  const res = await staffApi<T>(path, options)
  if (!res.ok) await leaveIfNotAllowed(res)
  return res
}

export const refPath = (ref: string) => encodeURIComponent(ref.trim().toUpperCase())
