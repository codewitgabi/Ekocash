import { cva } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { STATUS_META, staffStatusMeta, type OrderStatus } from "@/lib/order-status"

const chipVariants = cva(
  "inline-flex h-7 w-fit shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap [&_svg]:size-3.5",
  {
    variants: {
      tone: {
        muted: "bg-muted text-muted-foreground",
        brand: "bg-brand text-brand-foreground",
        primary: "bg-primary text-primary-foreground",
        success: "bg-success-soft text-success",
        warning: "bg-warning-soft text-warning",
        destructive: "bg-destructive text-destructive-foreground",
        secondary: "bg-secondary text-secondary-foreground",
      },
    },
  }
)

/** Order status as a coloured chip. `forStaff` names the states customers only see as "Delivering now". */
export function StatusChip({ status, forStaff = false, className }: { status: OrderStatus; forStaff?: boolean; className?: string }) {
  const { label, tone, icon: Icon } = forStaff ? staffStatusMeta(status) : STATUS_META[status]
  return (
    <span data-status={status} className={cn(chipVariants({ tone }), className)}>
      <Icon aria-hidden="true" />
      {label}
    </span>
  )
}
