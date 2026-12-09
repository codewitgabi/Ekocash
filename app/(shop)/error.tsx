"use client"

import { ErrorContent } from "@/components/common/ErrorContent"

/** A page in this group failed: the message inside the group's layout. */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorContent error={error} retry={retry} />
}
