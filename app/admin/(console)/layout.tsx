import { Suspense } from "react"

import { ConsoleShell } from "./_components/ConsoleShell"
import { ConsoleSkeleton } from "./_components/ConsoleSkeleton"

/** Signed-in staff console: sidebar (a top bar on phones) + page. */
export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ConsoleSkeleton />}>
      <ConsoleShell>{children}</ConsoleShell>
    </Suspense>
  )
}
