import { redirect } from "next/navigation"

import { ROLE_HOME } from "@/lib/admin/roles"
import { getStaff } from "@/lib/admin/session"

import { AdminAuthHeading } from "../../_components/AdminAuthHeading"
import { StaffLoginForm } from "./StaffLoginForm"

/** Signed in already: straight to the console. Otherwise the password step. */
export async function StaffLoginPanel({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [staff, params] = await Promise.all([getStaff(), searchParams])
  if (staff) redirect(ROLE_HOME[staff.role])

  const notice = params.reason === "expired" ? "Your sign-in timed out. Enter your password again." : null
  const invited = params.reason === "invited"

  return (
    <>
      <AdminAuthHeading title="Staff sign-in">
        <p>
          {invited
            ? "Your password is set. Sign in with it, then set up your authenticator app."
            : "Use your work email and password. You'll confirm with your authenticator app next."}
        </p>
      </AdminAuthHeading>
      <StaffLoginForm notice={notice} />
    </>
  )
}
