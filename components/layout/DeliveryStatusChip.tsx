import { cva } from "class-variance-authority"

import type { ShopStatus } from "@/lib/shop-status"
import { cn } from "@/lib/utils"

const chipVariants = cva("inline-flex h-7 w-fit shrink-0 items-center gap-2 rounded-full px-3 text-xs font-semibold whitespace-nowrap", {
  variants: {
    delivery: {
      running: "bg-success-soft text-success",
      paused: "bg-warning-soft text-warning",
    },
    surface: {
      page: "",
      // The home hero is always dark, whatever the theme.
      dark: "bg-white/8 text-[#f5efea]",
    },
  },
})

const dotVariants = cva("size-2 shrink-0 rounded-full", {
  variants: {
    delivery: { running: "bg-success", paused: "bg-warning" },
    surface: { page: "", dark: "" },
  },
  compoundVariants: [
    { delivery: "running", surface: "dark", className: "bg-[#86d4a1]" },
    { delivery: "paused", surface: "dark", className: "bg-[#f0c163]" },
  ],
})

const LABEL: Record<ShopStatus["delivery"], string> = {
  running: "Auto delivery on",
  paused: "Delivery paused",
}

/** "Auto delivery on" with a green dot, or "Delivery paused". */
export function DeliveryStatusChip({
  delivery,
  surface = "page",
  className,
}: {
  delivery: ShopStatus["delivery"]
  surface?: "page" | "dark"
  className?: string
}) {
  return (
    <span data-delivery={delivery} className={cn(chipVariants({ delivery, surface }), className)}>
      <span aria-hidden="true" className={cn(dotVariants({ delivery, surface }))} />
      {LABEL[delivery]}
    </span>
  )
}
