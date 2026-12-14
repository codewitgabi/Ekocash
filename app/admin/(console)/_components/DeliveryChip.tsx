/** Sidebar warning while delivery is paused; nothing while it runs. Shrinks to the dot when the sidebar is collapsed. */
export function DeliveryChip({ paused }: { paused: boolean }) {
  if (!paused) return null
  const label = "Delivery paused"
  return (
    <div
      className="flex items-center gap-2 rounded-md px-2 py-1 text-xs text-muted-foreground group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
      title={label}
    >
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-warning" />
      <span className="text-warning group-data-[collapsible=icon]:sr-only">{label}</span>
    </div>
  )
}
