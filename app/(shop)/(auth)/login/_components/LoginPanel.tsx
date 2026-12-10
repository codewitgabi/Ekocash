import { redirect } from "next/navigation"

import { FieldSeparator } from "@/components/ui/field"
import { safeNextPath } from "@/lib/auth/next-path"
import { getPendingLogin, peekSession } from "@/lib/auth/session"

import { GoogleButton } from "./GoogleButton"
import { LoginForm } from "./LoginForm"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

/** Reads the request (session, ?next=, earlier email) and renders the sign-in options. */
export async function LoginPanel({ searchParams }: { searchParams: SearchParams }) {
  const [params, session, pending] = await Promise.all([searchParams, peekSession(), getPendingLogin()])
  const next = safeNextPath(params.next)

  // Already logged in: carry on to where they were going.
  if (session) {
    redirect(session.profileComplete ? (next ?? "/packages") : "/welcome")
  }

  const googleError =
    params.error === "google_cancelled"
      ? "Google sign-in was cancelled. Use your email instead, or try Google again."
      : params.error === "google_failed"
        ? "We couldn't sign you in with Google. Use your email instead, or try again in a minute."
        : null

  return (
    <div className="flex flex-col gap-6">
      {googleError && (
        <p role="alert" className="rounded-xl bg-muted px-4 py-3 text-sm text-pretty">
          {googleError}
        </p>
      )}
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
