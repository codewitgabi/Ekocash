import { redirect } from "next/navigation"

import { safeNextPath } from "@/lib/auth/next-path"
import { hasCompletedWelcome } from "@/lib/auth/profiles"
import { getSession } from "@/lib/auth/session"

import { WelcomeForm } from "./WelcomeForm"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

/** Only for a logged-in customer who hasn't done this step yet. */
export async function WelcomePanel({ searchParams }: { searchParams: SearchParams }) {
  const [params, session] = await Promise.all([searchParams, getSession()])
  const next = safeNextPath(params.next)

  if (!session) redirect("/login?next=/welcome")
  if (hasCompletedWelcome(session.email)) redirect(next ?? "/packages")

  return <WelcomeForm next={next} />
}
