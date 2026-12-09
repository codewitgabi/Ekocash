"use server"

import { redirect } from "next/navigation"

import { RESEND_AFTER_MS, sendLoginCode, verifyLoginCode } from "@/lib/auth/login-code"
import { getPendingLogin } from "@/lib/auth/session"

export type VerifyState = {
  error: string | null
  /** Bumped on every failed try, to replay the shake. */
  attempt: number
  locked: boolean
}

/** Checks the 6-digit code; on success logs in and moves on. */
export async function verifyCode(prev: VerifyState, formData: FormData): Promise<VerifyState> {
  const code = String(formData.get("code") ?? "").replace(/\D/g, "")
  const fail = (error: string, locked = false) => ({ error, locked, attempt: prev.attempt + 1 })

  if (code.length !== 6) return fail("Enter all 6 digits of the code.")

  const result = await verifyLoginCode(code)
  if (result.ok) {
    const next = result.next ? `?next=${encodeURIComponent(result.next)}` : ""
    redirect(result.firstLogin ? `/welcome${next}` : (result.next ?? "/packages"))
  }

  switch (result.reason) {
    case "no_login":
      redirect("/login")
    case "expired":
      return fail("This code has expired. Send a new one below.")
    case "locked":
      return fail(`Too many attempts. Try again in ${result.retryInMinutes} minutes.`, true)
    case "wrong":
      return fail(
        `That code isn't right. ${result.attemptsLeft} ${result.attemptsLeft === 1 ? "try" : "tries"} left.`
      )
  }
}

export type ResendState = {
  resendAt: number
  serverNow: number
  error: string | null
  sent: boolean
}

/** Sends a fresh code to the same email. */
export async function resendCode(prev: ResendState): Promise<ResendState> {
  const pending = await getPendingLogin()
  if (!pending) redirect("/login")

  const result = await sendLoginCode(pending.email, pending.next)
  const now = Date.now()
  if (!result.ok) {
    const error =
      result.reason === "too_soon"
        ? `Try again in ${result.retryInSeconds}s.`
        : "We couldn't send a new code. Try again in a minute."
    return { ...prev, serverNow: now, sent: false, error }
  }
  return { resendAt: now + RESEND_AFTER_MS, serverNow: now, error: null, sent: true }
}
