import { STATUS_META, type OrderStatus } from "@/lib/order-status"
import { cn } from "@/lib/utils"

const TONE: Record<string, string> = {
  muted: "bg-muted text-muted-foreground",
  brand: "bg-brand text-brand-foreground",
  primary: "bg-primary text-primary-foreground",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  destructive: "bg-destructive/10 text-destructive",
  secondary: "bg-secondary text-secondary-foreground",
}

/**
 * Big status word and icon. Keyed on the status, so the icon pops in again
 * whenever it changes (skipped with reduced motion). Announced politely.
 */
export function StatusHero({ status }: { status: OrderStatus }) {
  const { label, tone, icon: Icon } = STATUS_META[status]

  return (
    <div aria-live="polite" className="flex flex-col items-start gap-4">
      <span
        key={status}
        className={cn(
          "flex size-14 items-center justify-center rounded-full motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:fade-in motion-safe:duration-500",
          TONE[tone]
        )}
      >
        <Icon aria-hidden="true" className="size-7" />
      </span>
      <h1 className="font-heading text-[2.75rem] leading-[1.02] font-normal tracking-[-0.02em] sm:text-6xl">{label}</h1>
    </div>
  )
}
