import { cn } from "@/lib/utils"

/** Sidebar line: automatic delivery on, or paused. Shrinks to the dot when the sidebar is collapsed. */
export function DeliveryChip({ paused }: { paused: boolean }) {
  const label = paused ? "Delivery paused" : "Auto delivery on"
  return (
    <div
      className="flex items-center gap-2 rounded-md px-2 py-1 text-xs text-muted-foreground group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
      title={label}
    >
      <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", paused ? "bg-warning" : "bg-success")} />
      <span className={cn("group-data-[collapsible=icon]:sr-only", paused && "text-warning")}>{label}</span>
    </div>
  )
}
