import { Suspense } from "react"
import type { Metadata } from "next"

import { PopupsLoader } from "./_components/PopupsLoader"
import { PopupsSkeleton } from "./_components/PopupsSkeleton"

export const metadata: Metadata = { title: "Pop-ups" }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default function PopupsPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<PopupsSkeleton />}>
      <PopupsLoader searchParams={searchParams} />
    </Suspense>
  )
}
