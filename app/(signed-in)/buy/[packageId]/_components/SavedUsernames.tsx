"use client"

import { cn } from "@/lib/utils"

/** One-tap chips for usernames saved on the account. Fills both username boxes. */
export function SavedUsernames({
  names,
  selected,
  onPick,
}: {
  names: string[]
  selected: string
  onPick: (name: string) => void
}) {
  if (names.length === 0) return null

  return (
    <div role="group" aria-labelledby="saved-usernames-label" className="flex flex-col gap-2">
      <span id="saved-usernames-label" className="text-sm font-medium">
        Saved usernames
      </span>
      <div className="flex flex-wrap gap-2">
        {names.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={selected === name}
            onClick={() => onPick(name)}
            className={cn(
              "data h-11 rounded-full border px-4 text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
              selected === name ? "border-primary bg-primary/10" : "hover:bg-muted"
            )}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  )
}
