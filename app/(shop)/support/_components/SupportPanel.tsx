import { peekSession } from "@/lib/auth/session"
import { isOrderRef, normaliseOrderRef } from "@/lib/order-ref"

import { SupportForm } from "./SupportForm"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

/** Prefills the email when signed in, and the order ref from ?ref=. */
export async function SupportPanel({ searchParams }: { searchParams: SearchParams }) {
  const [session, query] = await Promise.all([peekSession(), searchParams])
  const ref = normaliseOrderRef(query.ref)

  return <SupportForm defaultEmail={session?.email ?? ""} defaultOrderRef={isOrderRef(ref) ? ref : ""} />
}
