import { Suspense } from "react"
import type { Metadata } from "next"

import { QueueLoader } from "./_components/QueueLoader"
import { QueueSkeleton } from "./_components/QueueSkeleton"

export const metadata: Metadata = { title: "Delivery queue" }

export default function QueuePage() {
  return (
    <Suspense fallback={<QueueSkeleton />}>
      <QueueLoader />
    </Suspense>
  )
}
