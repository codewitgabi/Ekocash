"use server"

import { redirect } from "next/navigation"

import { sendLoginCode } from "@/lib/auth/login-code"
import { safeNextPath } from "@/lib/auth/next-path"
import { verifyTurnstile } from "@/lib/turnstile"

export type LoginState = {
  email: string
  error?: string
  field?: "email"
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** Checks the email and Turnstile, then sends a login code. */
export async function requestLoginCode(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase()

  if (!EMAIL.test(email)) {
    return { email, field: "email", error: "Enter a valid email address, like you@example.com." }
  }
  if (!(await verifyTurnstile(formData.get("cf-turnstile-response")))) {
    return { email, error: "We couldn't complete the security check. Wait for it to finish, then press Continue." }
  }

  const result = await sendLoginCode(email, safeNextPath(formData.get("next")))
  if (!result.ok) {
    return {
      email,
      error:
        result.reason === "too_soon"
          ? `We just sent you a code. Try again in ${result.retryInSeconds}s.`
          : "We couldn't send your code just now. Try again in a minute.",
    }
  }

  redirect("/login/verify")
}
