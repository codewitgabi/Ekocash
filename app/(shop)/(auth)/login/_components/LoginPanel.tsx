import { redirect } from "next/navigation"

import { FieldSeparator } from "@/components/ui/field"
import { safeNextPath } from "@/lib/auth/next-path"
import { hasCompletedWelcome } from "@/lib/auth/profiles"
import { getPendingLogin, getSession } from "@/lib/auth/session"

import { GoogleButton } from "./GoogleButton"
import { LoginForm } from "./LoginForm"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

/** Reads the request (session, ?next=, earlier email) and renders the sign-in options. */
export async function LoginPanel({ searchParams }: { searchParams: SearchParams }) {
  const [params, session, pending] = await Promise.all([searchParams, getSession(), getPendingLogin()])
  const next = safeNextPath(params.next)

  // Already logged in: carry on to where they were going.
  if (session) {
    redirect(hasCompletedWelcome(session.email) ? (next ?? "/packages") : "/welcome")
  }

  return (
    <div className="flex flex-col gap-6">
      <LoginForm defaultEmail={pending?.email ?? ""} next={next} />
      {process.env.GOOGLE_AUTH_URL && (
        <>
          <FieldSeparator>or</FieldSeparator>
          <GoogleButton next={next} />
        </>
      )}
    </div>
  )
}
