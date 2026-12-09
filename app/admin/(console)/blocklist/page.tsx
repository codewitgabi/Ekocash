import { Suspense } from "react"
import type { Metadata } from "next"

import { BlocklistLoader } from "./_components/BlocklistLoader"
import { BlocklistSkeleton } from "./_components/BlocklistSkeleton"

export const metadata: Metadata = { title: "Blocklist" }

export default function BlocklistPage({ searchParams }: PageProps<"/admin/blocklist">) {
  return (
    <Suspense fallback={<BlocklistSkeleton />}>
      <BlocklistLoader searchParams={searchParams} />
    </Suspense>
  )
}
