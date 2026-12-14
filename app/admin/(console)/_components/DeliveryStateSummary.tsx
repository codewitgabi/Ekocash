import { Badge } from "@/components/ui/badge"
import type { DeliveryControl } from "@/lib/admin/delivery-types"
import { formatDateTime, formatTime } from "@/lib/dates"
import { cn } from "@/lib/utils"

/** Running or paused (with who, when and why), the dry-run flag, and the latest health check. */
export function DeliveryStateSummary({ control }: { control: DeliveryControl }) {
  const { state, pause, dryRun, health } = control
  const pausedBy = pause ? (pause.by === "system" ? "the system" : (pause.staffName ?? "a former staff member")) : null

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <p className="flex items-center gap-2 text-lg font-semibold">
          <span aria-hidden="true" className={cn("size-2.5 rounded-full", state === "running" ? "bg-success" : "bg-warning")} />
          {state === "running" ? "Running" : "Paused"}
        </p>
        {dryRun && (
          <Badge variant="outline" className="border-warning/60 text-warning" title="Every step runs, but nothing is sent in the game">
            Dry run
          </Badge>
        )}
      </div>
      {pause && (
        <p className="text-sm text-pretty text-muted-foreground">
          Paused by {pausedBy} on {formatDateTime(pause.at)}.{" "}
          {pause.reason ? <span className="text-foreground">“{pause.reason}”</span> : "No reason given."}
        </p>
      )}
      {state === "running" && <p className="text-sm text-muted-foreground">Paid orders are sent automatically as they come in.</p>}
      <p className={cn("text-sm", health.ok ? "text-muted-foreground" : "text-destructive")}>
        {health.ok ? "Health check OK" : `Health check failed: ${health.message ?? "no details"}`}
        <span className="text-muted-foreground"> · checked {formatTime(health.checkedAt)}</span>
      </p>
    </div>
  )
}
