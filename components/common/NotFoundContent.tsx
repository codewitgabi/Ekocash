import Link from "next/link"
import { MapPinOffIcon } from "lucide-react"

import { StatusPage } from "@/components/common/StatusPage"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** 404 message with the two places people most likely wanted. */
export function NotFoundContent() {
  return (
    <StatusPage
      icon={MapPinOffIcon}
      title="We can't find that page"
      actions={
        <>
          <Link href="/packages" className={cn(buttonVariants({ size: "lg" }), "rounded-full px-8")}>
            See packages
          </Link>
          <Link href="/track" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "rounded-full px-8")}>
            Track an order
          </Link>
        </>
      }
    >
      <p>The link may be old or mistyped. If you were looking for an order, check the reference in your email.</p>
    </StatusPage>
  )
}
