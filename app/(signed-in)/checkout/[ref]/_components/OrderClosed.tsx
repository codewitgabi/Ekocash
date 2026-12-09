import Link from "next/link"
import { TimerOffIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import type { PublicOrder } from "@/lib/order-types"
import { cn } from "@/lib/utils"

/** An unpaid order that has expired or been cancelled: offer a fresh start. */
export function OrderClosed({ order }: { order: PublicOrder }) {
  return (
    <div className="flex flex-col items-start gap-5">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted">
        <TimerOffIcon aria-hidden="true" className="size-6 text-muted-foreground" />
      </span>
      <h1 className="font-heading text-[2.5rem] leading-[1.05] font-normal tracking-[-0.02em] sm:text-5xl">
        This order expired
      </h1>
      <p className="text-lg text-pretty text-muted-foreground">
        Order <span className="data text-foreground">{order.ref}</span> wasn&apos;t paid in time, so it&apos;s closed. If
        you already sent a bank transfer, it will still show up on this order once it arrives, and our team will
        review it.
      </p>
      <Link href={`/buy/${order.packageId}`} className={cn(buttonVariants({ size: "lg" }), "rounded-full px-8")}>
        Start again
      </Link>
    </div>
  )
}
