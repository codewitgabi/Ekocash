import { formatUnits, formatUnitsShort } from "@/lib/money"
import { cn } from "@/lib/utils"

import { ShortAmount } from "./ShortAmount"

/**
 * A Game Naira amount, in the data style. The caller adds the label.
 * `short` abbreviates from a billion ("5B") for browsing; what's being sent
 * stays exact.
 */
export function Units({ value, short, className }: { value: number; short?: boolean; className?: string }) {
  const full = formatUnits(value)
  return <ShortAmount short={short ? formatUnitsShort(value) : full} full={full} className={cn("data", className)} />
}
