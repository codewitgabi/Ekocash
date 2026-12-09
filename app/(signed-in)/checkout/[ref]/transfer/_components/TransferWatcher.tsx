"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useOrderStatus } from "@/hooks/useOrderStatus"
import { isPastPayment, type PublicOrder } from "@/lib/order-types"

/**
 * "I've sent it" only starts checking with the server; it never marks the
 * order paid. Once the bank confirms, moves on to the order page.
 */
export function TransferWatcher({ order: initial }: { order: PublicOrder }) {
  const router = useRouter()
  const [watching, setWatching] = useState(false)
  const { order } = useOrderStatus(initial, { intervalMs: 5000, enabled: watching })

  useEffect(() => {
    if (isPastPayment(order.status) || order.status === "EXPIRED") router.replace(`/orders/${order.ref}`)
  }, [order.status, order.ref, router])

  if (!watching) {
    return (
      <Button type="button" size="lg" onClick={() => setWatching(true)} className="w-full rounded-full">
        I&apos;ve sent it
      </Button>
    )
  }

  return (
    <div role="status" className="flex items-start gap-3 rounded-2xl border px-5 py-4">
      <Loader2Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 animate-spin text-primary motion-reduce:animate-none" />
      <div>
        <p className="font-medium">Waiting for your bank…</p>
        <p className="text-sm text-muted-foreground">
          Transfers usually confirm in 1–5 minutes. You can leave this page open; we&apos;ll move on as soon as it lands.
        </p>
      </div>
    </div>
  )
}
