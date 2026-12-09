import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { ROLE_LABELS } from "@/lib/admin/roles"
import { findInvite, PASSWORD_MIN } from "@/lib/admin/staff-admin"
import { requestTime } from "@/lib/server-time"

import { AdminAuthHeading } from "../../../_components/AdminAuthHeading"
import { AcceptInviteForm } from "./AcceptInviteForm"

const DEAD_LINK = {
  invalid: { title: "This link doesn't work", text: "It may have been replaced by a newer invite, or cancelled. Ask an admin for a new link." },
  used: { title: "Invite already used", text: "Your account is set up. Sign in with your email and password." },
  expired: { title: "This invite has expired", text: "Invite links last 3 days. Ask an admin to send you a new one." },
} as const

/** Shows who the invite is for and asks for a password. */
export async function AcceptInvitePanel({ params }: { params: Promise<{ token: string }> }) {
  const [{ token }, now] = await Promise.all([params, requestTime()])
  const found = findInvite(token, now)

  if ("reason" in found) {
    const copy = DEAD_LINK[found.reason]
    return (
      <>
        <AdminAuthHeading title={copy.title}>
          <p>{copy.text}</p>
        </AdminAuthHeading>
        <Link href="/admin/login" className={buttonVariants({ className: "w-full" })}>
          Go to sign-in
        </Link>
      </>
    )
  }

  const { invite } = found
  return (
    <>
      <AdminAuthHeading title={`Welcome, ${invite.name.split(" ")[0]}`}>
        <p>
          {invite.invitedBy} invited <span className="font-medium text-foreground">{invite.email}</span> to join as{" "}
          {ROLE_LABELS[invite.role]}. Choose a password, then sign in and set up your authenticator app.
        </p>
      </AdminAuthHeading>
      <AcceptInviteForm token={token} email={invite.email} minLength={PASSWORD_MIN} />
    </>
  )
}
