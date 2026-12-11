import type { Metadata } from "next"

import { ShopShell } from "@/components/layout/ShopShell"

/** Account, buy flow, checkout and orders: a compact footer, so the task stays in focus. */
export default function SignedInLayout({ children }: { children: React.ReactNode }) {
  return <ShopShell footer="compact">{children}</ShopShell>
}

/** Accounts, checkout and order pages are private: keep them out of search results. */
export const metadata: Metadata = { robots: { index: false, follow: false } }
