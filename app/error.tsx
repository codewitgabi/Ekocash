"use client"

import { ErrorContent } from "@/components/common/ErrorContent"

/** A layout below the root failed, so there's no header: just the message. */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="flex flex-1 items-center">
      <ErrorContent error={error} retry={retry} />
    </main>
  )
}
