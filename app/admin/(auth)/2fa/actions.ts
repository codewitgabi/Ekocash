"use server"

import { redirect } from "next/navigation"

import { ROLE_HOME } from "@/lib/admin/roles"
import { confirmTotpSetup, finishSetup, verifySecondStep } from "@/lib/admin/sign-in"

export type CodeState = {
  error: string | null
  /** Bumped on every failed try, to replay the shake. */
  attempt: number
  locked: boolean
}

export type SetupState = CodeState & { backupCodes: string[] | null }

type Failure =
  | { reason: "expired" | "unavailable" }
  | { reason: "wrong"; attemptsLeft: number }
  | { reason: "locked"; retryInMinutes: number }

function failureMessage(result: Failure): string {
  switch (result.reason) {
    case "expired":
      redirect("/admin/login?reason=expired")
    case "unavailable":
      return "We couldn't check your code just now. Try again in a minute."
    case "locked":
      return `Too many wrong codes. Try again in ${result.retryInMinutes} minutes.`
    case "wrong":
      return `That code isn't right. ${result.attemptsLeft} ${result.attemptsLeft === 1 ? "try" : "tries"} left.`
  }
}

/** First sign-in: checks the first code from the new authenticator, then hands back the backup codes. */
export async function confirmSetup(prev: SetupState, formData: FormData): Promise<SetupState> {
  const code = String(formData.get("code") ?? "").replace(/\D/g, "")
  if (code.length !== 6) return { ...prev, error: "Enter all 6 digits from your app.", attempt: prev.attempt + 1 }

  const result = await confirmTotpSetup(code)
  if (result.ok) return { error: null, attempt: prev.attempt, locked: false, backupCodes: result.backupCodes }
  return { error: failureMessage(result), attempt: prev.attempt + 1, locked: result.reason === "locked", backupCodes: null }
}

/** After the backup codes were saved: signs in. */
export async function continueAfterSetup() {
  const staff = await finishSetup()
  redirect(staff ? ROLE_HOME[staff.role] : "/admin/login?reason=expired")
}

/** An authenticator or backup code; on success signs in. */
export async function verifyStaffCode(prev: CodeState, formData: FormData): Promise<CodeState> {
  const kind = formData.get("kind") === "backup" ? "backup" : "app"
  const raw = String(formData.get("code") ?? "")
  const code = kind === "app" ? raw.replace(/\D/g, "") : raw

  if (kind === "app" && code.length !== 6) return { ...prev, error: "Enter all 6 digits from your app.", attempt: prev.attempt + 1 }
  if (kind === "backup" && code.replace(/[^a-z0-9]/gi, "").length !== 10) {
    return { ...prev, error: "Backup codes have 10 letters and numbers, like abcde-23456.", attempt: prev.attempt + 1 }
  }

  const result = await verifySecondStep(kind, code)
  if (result.ok) redirect(ROLE_HOME[result.staff.role])
  return { error: failureMessage(result), attempt: prev.attempt + 1, locked: result.reason === "locked" }
}
