import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

/** One headline number with a label and an optional line of context. */
export function KpiTile({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
}: {
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  icon: LucideIcon
  tone?: "default" | "warning"
}) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-card p-4">
      <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>{label}</span>
        <Icon aria-hidden="true" className={cn("size-4", tone === "warning" && "text-warning")} />
      </div>
      <div className={cn("data text-2xl font-semibold tracking-tight", tone === "warning" && "text-warning")}>{value}</div>
      {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
    </div>
  )
}
