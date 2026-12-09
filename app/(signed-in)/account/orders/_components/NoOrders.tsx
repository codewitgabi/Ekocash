import Link from "next/link"
import { ReceiptTextIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { cn } from "@/lib/utils"

/** Empty state for the orders list, with a way into the shop. */
export function NoOrders({ message }: { message: string }) {
  return (
    <Empty className="rounded-3xl border border-dashed py-14">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <ReceiptTextIcon />
        </EmptyMedia>
        <EmptyTitle>{message}</EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <Link href="/packages" className={cn(buttonVariants({ size: "lg" }), "rounded-full px-8")}>
          See packages
        </Link>
      </EmptyContent>
    </Empty>
  )
}
