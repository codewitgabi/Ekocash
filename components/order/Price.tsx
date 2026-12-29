import { formatMoney, type Currency } from "@/lib/money"
import { cn } from "@/lib/utils"

/** A server-priced amount in minor units (kobo or pesewas), shown in its currency in the data style. */
export function Price({ amount, currency, className }: { amount: number; currency: Currency; className?: string }) {
  return <span className={cn("data", className)}>{formatMoney(amount, currency)}</span>
}
