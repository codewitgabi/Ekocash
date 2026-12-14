import Link from "next/link"
import { redirect } from "next/navigation"
import QRCode from "qrcode"

import { ROLE_HOME } from "@/lib/admin/roles"
import { getStaff } from "@/lib/admin/session"
import { getPendingSignIn, startTotpSetup } from "@/lib/admin/sign-in"
import { requestTime } from "@/lib/server-time"

import { AdminAuthHeading } from "../../_components/AdminAuthHeading"
import { CodeForm } from "./CodeForm"
import { FinishSetup } from "./FinishSetup"
import { SetupFlow } from "./SetupFlow"

/** Second step: set up the authenticator on first sign-in, otherwise enter a code. */
export async function TwoStepPanel() {
  const now = await requestTime()
  const staff = await getStaff()
  if (staff) redirect(ROLE_HOME[staff.role])

  const pending = await getPendingSignIn(now)
  if (!pending) redirect("/admin/login?reason=expired")

  // A lockout is only known once a code is submitted; the backend reports it in that response.
  const lockedMinutes = 0
  const lockedMessage = null

  if (pending.secondStep === "setup") {
    const setup = await startTotpSetup(pending)
    // Setup already confirmed in this sign-in (the page was reloaded before continuing).
    if (!setup) {
      return (
        <>
          <AdminAuthHeading title="Two-step verification is on" />
          <FinishSetup />
        </>
      )
    }
    // Dark modules on white, whatever the theme: scanners need the contrast.
    const qrSvg = await QRCode.toString(setup.uri, {
      type: "svg",
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#141413", light: "#ffffff" },
    })
    return (
      <>
        <AdminAuthHeading title="Set up two-step verification">
          <p>
            Staff accounts need an authenticator app as well as a password. You&apos;ll use it each time you sign in as{" "}
            <span className="data text-foreground">{setup.email}</span>.
          </p>
        </AdminAuthHeading>
        <SetupFlow qrSvg={qrSvg} secret={setup.secret} locked={lockedMinutes > 0} lockedMessage={lockedMessage} />
      </>
    )
  }

  return (
    <>
      <AdminAuthHeading title="Enter your code">
        <p>Open your authenticator app and enter the 6-digit code it shows for this account.</p>
      </AdminAuthHeading>
      <CodeForm locked={lockedMinutes > 0} lockedMessage={lockedMessage} />
      <p className="mt-6 text-sm text-muted-foreground">
        Not you?{" "}
        <Link href="/admin/login" className="text-link underline underline-offset-4">
          Start again
        </Link>
      </p>
    </>
  )
}
