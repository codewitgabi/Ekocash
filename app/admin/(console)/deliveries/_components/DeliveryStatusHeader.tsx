import type { DeliveryControl } from "@/lib/admin/delivery-types"
import { formatUnits } from "@/lib/money"

import { formatRate } from "../../_components/delivery-format"
import { DeliveryControlButton } from "../../_components/DeliveryControlButton"
import { DeliveryStateSummary } from "../../_components/DeliveryStateSummary"

/** State, health and the switch, then today's sends per float account and the last hour's rates. */
export function DeliveryStatusHeader({ control }: { control: DeliveryControl }) {
  const { lastHour, accounts } = control
  return (
    <section aria-label="Automatic delivery" className="flex flex-col gap-4 rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <DeliveryStateSummary control={control} />
        <DeliveryControlButton state={control.state} />
      </div>

      <dl className="grid grid-cols-2 gap-3 border-t pt-4 text-sm sm:grid-cols-3 lg:grid-cols-4">
        <Stat label="Last hour" hint={lastHour.attempts === 1 ? "attempt" : "attempts"}>
          {formatUnits(lastHour.attempts)}
        </Stat>
        <Stat label="Success, last hour">{formatRate(lastHour.successRate)}</Stat>
        <Stat label="Unconfirmed, last hour" tone={(lastHour.unconfirmedRate ?? 0) > 0 ? "warning" : "default"}>
          {formatRate(lastHour.unconfirmedRate)}
        </Stat>
        {accounts.map((account) => (
          <Stat key={account.id} label={`${account.label}, today`} hint={account.sendsToday === 1 ? "send" : "sends"}>
            {formatUnits(account.sendsToday)}
          </Stat>
        ))}
      </dl>
    </section>
  )
}

function Stat({
  label,
  hint,
  tone = "default",
  children,
}: {
  label: string
  hint?: string
  tone?: "default" | "warning"
  children: React.ReactNode
}) {
  return (
    <div className="min-w-0">
      <dt className="truncate text-xs text-muted-foreground">{label}</dt>
      <dd className={tone === "warning" ? "text-base data text-warning" : "text-base data"}>
        {children}
        {hint && <span className="ml-1 text-xs font-normal text-muted-foreground">{hint}</span>}
      </dd>
    </div>
  )
}
