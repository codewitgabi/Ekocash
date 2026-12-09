import Link from "next/link"
import { CircleAlertIcon, InfoIcon } from "lucide-react"

import type { LimitCheck } from "@/lib/buy/limits"
import { cn } from "@/lib/utils"

/** Near a cap: a heads-up. Over a cap: blocks the order and points back to packages. */
export function LimitNotice({ check }: { check: Exclude<LimitCheck, { status: "ok" }> }) {
  const over = check.status === "over"
  const Icon = over ? CircleAlertIcon : InfoIcon

  return (
    <div
      role={over ? "alert" : "status"}
      className={cn(
        "flex gap-3 rounded-2xl px-5 py-4 text-sm",
        over ? "bg-destructive/10 text-destructive" : "bg-warning-soft text-warning"
      )}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div>
        <p>{check.message}</p>
        {over && (
          <Link href="/packages" className="mt-2 inline-flex h-11 items-center font-medium underline underline-offset-4">
            See other packages
          </Link>
        )}
      </div>
    </div>
  )
}
