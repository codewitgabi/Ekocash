import Link from "next/link"
import { redirect } from "next/navigation"

import { getLoginCodeStatus } from "@/lib/auth/login-code"

import { ResendCode } from "./ResendCode"
import { VerifyForm } from "./VerifyForm"

/** Reads the login in progress and renders the code step for it. */
export async function VerifyPanel() {
  const status = await getLoginCodeStatus()
  if (!status) redirect("/login")
  const { email, resendAt, serverNow, lockedForMinutes } = status

  return (
    <div className="flex flex-col gap-6">
      <p className="-mt-4 text-lg text-pretty text-muted-foreground">
        We sent a 6-digit code to <span className="data text-foreground [overflow-wrap:anywhere]">{email}</span>.{" "}
        <Link href="/login" className="text-link underline underline-offset-4">
          Change email
        </Link>
      </p>

      <VerifyForm
        locked={lockedForMinutes > 0}
        lockedMessage={lockedForMinutes > 0 ? `Too many attempts. Try again in ${lockedForMinutes} minutes.` : null}
      />

      <div className="flex flex-col gap-1">
        <ResendCode resendAt={resendAt} serverNow={serverNow} />
        <p className="text-sm text-muted-foreground">Can&apos;t find it? Check your spam or promotions folder.</p>
      </div>
    </div>
  )
}
