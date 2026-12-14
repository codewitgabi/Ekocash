"use server"

import { redirect } from "next/navigation"

import { checkPassword } from "@/lib/admin/sign-in"
import { isEmail, normaliseEmail } from "@/lib/email"

export type StaffLoginState = {
  email: string
  error?: string
  field?: "email" | "password"
  /** Bumped on every failed try, so the security check renders again. */
  attempt: number
}

/** Email + password; on success moves to the second step. */
export async function staffLogin(prev: StaffLoginState, formData: FormData): Promise<StaffLoginState> {
  const email = normaliseEmail(String(formData.get("email") ?? ""))
  const password = String(formData.get("password") ?? "")
  const fail = (error: string, field?: StaffLoginState["field"]) => ({ email, error, field, attempt: prev.attempt + 1 })

  if (!isEmail(email)) return fail("Enter your work email address.", "email")
  if (!password) return fail("Enter your password.", "password")
  // Only the backend verifies the security-check token: tokens are single-use, so verifying here too would spend it.
  const token = formData.get("cf-turnstile-response")
  const result = await checkPassword(email, password, typeof token === "string" && token ? token : null)
  if (!result.ok) {
    return fail(
      result.reason === "locked"
        ? `Too many wrong attempts. Try again in ${result.retryInMinutes} minutes.`
        : result.reason === "bot_check"
          ? "We couldn't complete the security check. Wait for it to finish, then press Continue."
          : result.reason === "unavailable"
            ? "We couldn't sign you in just now. Try again in a minute."
            : "That email and password don't match a staff account."
    )
  }

  redirect("/admin/2fa")
}
