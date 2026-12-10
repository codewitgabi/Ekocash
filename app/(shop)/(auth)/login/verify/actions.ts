"use server"

import { redirect } from "next/navigation"

import { resendLoginCode, verifyLoginCode } from "@/lib/auth/login-code"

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
    case "unavailable":
      return { ...prev, error: "We couldn't check your code just now. Try again in a minute." }
  }
}

export type ResendState = {
  resendAt: number
  serverNow: number
  error: string | null
  sent: boolean
  /** Bumped on every try, so the security check renders again. */
  attempt: number
}

/** Sends a fresh code to the same email. */
export async function resendCode(prev: ResendState, formData: FormData): Promise<ResendState> {
  const token = formData.get("cf-turnstile-response")
  const result = await resendLoginCode(typeof token === "string" && token ? token : null)
  const attempt = prev.attempt + 1
  if (result.ok) return { resendAt: result.resendAt, serverNow: result.serverNow, error: null, sent: true, attempt }

  switch (result.reason) {
    case "no_login":
      redirect("/login")
    case "too_soon":
      return { ...prev, attempt, sent: false, error: `Try again in ${result.retryInSeconds}s.` }
    case "bot_check":
      return { ...prev, attempt, sent: false, error: "Wait for the security check to finish, then try again." }
    default:
      return { ...prev, attempt, sent: false, error: "We couldn't send a new code. Try again in a minute." }
  }
}
