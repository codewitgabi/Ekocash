import { formatMoney, formatMoneyShort, type Currency } from "@/lib/money"
import { cn } from "@/lib/utils"

import { ShortAmount } from "./ShortAmount"

/**
 * A server-priced amount in minor units (kobo or pesewas), shown in its
 * currency in the data style. `short` abbreviates from a billion ("₦1.5B")
 * for browsing; anything being charged or recorded stays exact.
 */
export function Price({ amount, currency, short, className }: { amount: number; currency: Currency; short?: boolean; className?: string }) {
  const full = formatMoney(amount, currency)
  return <ShortAmount short={short ? formatMoneyShort(amount, currency) : full} full={full} className={cn("data", className)} />
}
