import { Badge } from "@/components/ui/badge"
import type { FloatAccountView } from "@/lib/admin/float-types"
import { formatDateTime } from "@/lib/dates"
import { formatUnits } from "@/lib/money"
import { cn } from "@/lib/utils"

/** One float account: available now, held for deliveries, and last count. */
export function FloatAccountCard({ account, lowUnits, action }: { account: FloatAccountView; lowUnits: number; action?: React.ReactNode }) {
  const low = account.available < lowUnits
  return (
    <section aria-label={account.label} className={cn("flex flex-col gap-3 rounded-lg border bg-card p-4", low && "border-warning/60")}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-semibold">{account.label}</h3>
        {low && (
          <Badge variant="outline" className="border-warning/60 text-warning">
            Low
          </Badge>
        )}
      </div>
      <div>
        <p className="text-xs text-muted-foreground">Available</p>
        <p className="text-2xl data font-semibold tracking-tight">{formatUnits(account.available)}</p>
      </div>
      <dl className="grid grid-cols-2 gap-2 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Held for deliveries</dt>
          <dd className="data">
            {formatUnits(account.reserved)}
            {account.deliveringCount > 0 && <span className="text-muted-foreground"> · {account.deliveringCount}</span>}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Should be in game</dt>
          <dd className="data">{formatUnits(account.balance)}</dd>
        </div>
      </dl>
      <p className="text-xs text-muted-foreground">
        {account.lastReconciled
          ? `Last counted ${formatDateTime(account.lastReconciled.at)} by ${account.lastReconciled.staffName}`
          : "Never counted against the game"}
      </p>
      {action}
    </section>
  )
}
