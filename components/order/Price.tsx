import { cn } from "@/lib/utils"
import { formatKobo } from "@/lib/money"

/** A server-priced amount in kobo, shown as naira in the data style. */
export function Price({
  kobo,
  className,
}: {
  kobo: number
  className?: string
}) {
  return <span className={cn("data", className)}>{formatKobo(kobo)}</span>
}
