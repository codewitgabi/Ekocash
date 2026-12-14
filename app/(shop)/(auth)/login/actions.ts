"use server"

import { redirect } from "next/navigation"

import { sendLoginCode } from "@/lib/auth/login-code"
import { safeNextPath } from "@/lib/auth/next-path"
import { isEmail } from "@/lib/email"

export type LoginState = {
  email: string
  error?: string
  field?: "email"
}

const EMAIL_ERROR = "Enter a valid email address, like you@example.com."

/** Checks the email, then asks the backend to send a code (it also checks the security check). */
export async function requestLoginCode(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase()
  if (!isEmail(email)) return { email, field: "email", error: EMAIL_ERROR }

  const token = formData.get("cf-turnstile-response")
  const result = await sendLoginCode(email, safeNextPath(formData.get("next")), typeof token === "string" && token ? token : null)
  if (!result.ok) {
    switch (result.reason) {
      case "invalid_email":
        return { email, field: "email", error: EMAIL_ERROR }
      case "bot_check":
        return { email, error: "We couldn't complete the security check. Wait for it to finish, then press Continue." }
      case "too_soon":
        return { email, error: `We just sent you a code. Try again in ${result.retryInSeconds}s.` }
      default:
        return { email, error: "We couldn't send your code just now. Try again in a minute." }
    }
  }

  redirect("/login/verify")
}
