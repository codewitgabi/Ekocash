import { Suspense } from "react"
import type { Metadata } from "next"

import { ReviewLoader } from "./_components/ReviewLoader"
import { ReviewSkeleton } from "./_components/ReviewSkeleton"

export const metadata: Metadata = { title: "Risk review" }

export default function ReviewPage() {
  return (
    <Suspense fallback={<ReviewSkeleton />}>
      <ReviewLoader />
    </Suspense>
  )
}
