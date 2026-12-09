import { Suspense } from "react"
import type { Metadata } from "next"

import { FloatLoader } from "./_components/FloatLoader"
import { FloatSkeleton } from "./_components/FloatSkeleton"

export const metadata: Metadata = { title: "Float" }

export default function FloatPage({ searchParams }: PageProps<"/admin/float">) {
  return (
    <Suspense fallback={<FloatSkeleton />}>
      <FloatLoader searchParams={searchParams} />
    </Suspense>
  )
}
