import type { Metadata } from "next"

import { NotFoundContent } from "@/components/common/NotFoundContent"
import { ShopShell } from "@/components/layout/ShopShell"

export const metadata: Metadata = { title: "Page not found" }

/** Any URL that matches no route: the 404 inside the normal header and footer. */
export default function NotFound() {
  return (
    <ShopShell footer="full">
      <NotFoundContent />
    </ShopShell>
  )
}
