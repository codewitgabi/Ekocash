import { MailIcon } from "lucide-react"

import { StatusChip } from "@/components/order/StatusChip"

/** Illustration: a delivered order plus the confirmation email. */
export function StepReceiveArt() {
  return (
    <div aria-hidden="true" className="flex w-full max-w-64 flex-col gap-2 text-left">
      <div data-art-item className="rounded-xl border bg-card p-4">
        <StatusChip status="DELIVERED" />
        <p className="mt-3 font-heading text-2xl leading-tight">
          <span className="data">25,000</span> Game Naira
        </p>
        <p className="text-xs text-muted-foreground">
          to <span className="data text-foreground">your_username</span>
        </p>
      </div>
      <div data-art-item className="flex items-center gap-3 rounded-xl border bg-card p-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand text-brand-foreground">
          <MailIcon className="size-4" />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-medium">Your order is delivered</span>
          <span className="block truncate text-xs text-muted-foreground">Email · just now</span>
        </span>
      </div>
    </div>
  )
}
