import { Suspense } from "react"
import type { Metadata } from "next"

import { AdminAuthSkeleton } from "../../_components/AdminAuthSkeleton"
import { AcceptInvitePanel } from "./_components/AcceptInvitePanel"

export const metadata: Metadata = { title: "Join the staff console", referrer: "no-referrer" }

export default function AcceptInvitePage({ params }: PageProps<"/admin/invite/[token]">) {
  return (
    <Suspense fallback={<AdminAuthSkeleton />}>
      <AcceptInvitePanel params={params} />
    </Suspense>
  )
}
