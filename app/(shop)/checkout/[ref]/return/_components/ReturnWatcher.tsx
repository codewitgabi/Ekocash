"use client"

import { useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { buttonVariants } from "@/components/ui/button"
import { useOrderStatus } from "@/hooks/useOrderStatus"
import { isPastPayment, type PublicOrder } from "@/lib/order-types"
import { cn } from "@/lib/utils"

import { ConfirmingPayment } from "./ConfirmingPayment"

/** Checks every 3s for up to 2 minutes, then routes to the right place. */
export function ReturnWatcher({ order: initial }: { order: PublicOrder }) {
  const router = useRouter()
  const { order, timedOut } = useOrderStatus(initial, { intervalMs: 3000, maxMs: 2 * 60_000 })

  useEffect(() => {
    if (isPastPayment(order.status)) router.replace(`/orders/${order.ref}`)
    else if (order.lastAttemptFailed || order.status === "EXPIRED") router.replace(`/checkout/${order.ref}?payment=failed`)
  }, [order.status, order.lastAttemptFailed, order.ref, router])

  if (!timedOut) return <ConfirmingPayment />

  return (
    <div className="flex flex-col items-center gap-5 py-10 text-center">
      <h1 className="font-heading text-4xl tracking-tight">Still confirming</h1>
      <p className="max-w-sm text-muted-foreground">
        Your bank is taking a little longer than usual. We&apos;ll email you as soon as it&apos;s confirmed, and your order
        page updates by itself.
      </p>
      <Link href={`/orders/${order.ref}`} className={cn(buttonVariants({ size: "lg" }), "rounded-full px-8")}>
        Go to your order
      </Link>
    </div>
  )
}
