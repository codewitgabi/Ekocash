import Link from "next/link"

import { Screenshot } from "@/components/admin/Screenshot"
import { deliveryErrorLabel, type AttemptOutcome, type DeliveryAttempt } from "@/lib/admin/delivery-types"
import { formatDateTime } from "@/lib/dates"
import { cn } from "@/lib/utils"

const OUTCOMES: Record<AttemptOutcome, { label: string; className: string }> = {
  sent: { label: "Sent", className: "text-success" },
  failed: { label: "Failed", className: "text-destructive" },
  unconfirmed: { label: "Unconfirmed", className: "text-warning" },
}

const seconds = (ms: number) => `${(ms / 1000).toLocaleString("en-NG", { maximumFractionDigits: 1 })} s`

/** Each automatic send for one order, oldest first, with the game's (redacted) reply and a screenshot on demand. */
export function AttemptHistory({ orderRef, attempts }: { orderRef: string; attempts: DeliveryAttempt[] }) {
  return (
    <ol className="flex flex-col gap-2 text-sm">
      {attempts.map((attempt) => {
        const outcome = OUTCOMES[attempt.outcome]
        const error = deliveryErrorLabel(attempt.errorCode)
        return (
          <li key={attempt.n} className="flex flex-col gap-1 rounded-md border p-2">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="data">#{attempt.n}</span>
              <time dateTime={new Date(attempt.at).toISOString()} className="text-xs data text-muted-foreground">
                {formatDateTime(attempt.at)}
              </time>
              <span className={cn("font-medium", outcome.className)}>{outcome.label}</span>
              {error && (
                <span>
                  {error} <span className="text-xs data text-muted-foreground">{attempt.errorCode}</span>
                </span>
              )}
              {attempt.durationMs !== null && <span className="text-xs data text-muted-foreground">{seconds(attempt.durationMs)}</span>}
              {attempt.floatAccount && <span className="text-xs text-muted-foreground">from {attempt.floatAccount}</span>}
            </div>
            {attempt.errorCode === "popup_blocked" && (
              <p>
                <Link href="/admin/deliveries/popups" className="text-link underline-offset-4 hover:underline">
                  See the pop-ups it met
                </Link>
              </p>
            )}
            {attempt.hasScreenshot && (
              <Screenshot
                src={`/admin/screenshots/attempts/${encodeURIComponent(orderRef)}/${attempt.n}`}
                alt={`The game when send ${attempt.n} failed`}
              />
            )}
            {attempt.response && (
              <details className="text-xs">
                <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">Game&apos;s reply</summary>
                <pre className="mt-1 max-h-48 overflow-auto rounded bg-muted p-2 [overflow-wrap:anywhere] whitespace-pre-wrap">
                  {attempt.response}
                </pre>
              </details>
            )}
          </li>
        )
      })}
    </ol>
  )
}
