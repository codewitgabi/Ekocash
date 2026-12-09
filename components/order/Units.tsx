import { cn } from "@/lib/utils"
import { formatUnits } from "@/lib/money"

/** A Game Naira amount, in the data style. The caller adds the label. */
export function Units({
  value,
  className,
}: {
  value: number
  className?: string
}) {
  return <span className={cn("data", className)}>{formatUnits(value)}</span>
}
