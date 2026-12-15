import { Badge } from "@/components/ui/badge"
import { OUTCOME_LABELS, type AttemptOutcome, type DeliveryOutcome } from "@/lib/admin/delivery-types"

const TONES: Record<DeliveryOutcome | AttemptOutcome, string> = {
  unconfirmed: "bg-warning-soft text-warning",
  on_hold: "bg-warning-soft text-warning",
  refund_pending: "border-border text-foreground",
  refunded: "bg-secondary text-secondary-foreground",
  failed: "bg-destructive/10 text-destructive dark:bg-destructive/20",
  delivered: "bg-success-soft text-success",
  sent: "bg-success-soft text-success",
}

const LABELS: Record<DeliveryOutcome | AttemptOutcome, string> = { ...OUTCOME_LABELS, sent: "Sent" }

/** A delivery's outcome, or one attempt's, in a coloured badge. */
export function OutcomeBadge({ outcome }: { outcome: DeliveryOutcome | AttemptOutcome }) {
  return (
    <Badge variant="outline" className={TONES[outcome]}>
      {LABELS[outcome]}
    </Badge>
  )
}
