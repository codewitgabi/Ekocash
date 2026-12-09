import { Kbd } from "@/components/ui/kbd"

const SHORTCUTS = [
  ["N", "Claim next"],
  ["U", "Copy username"],
  ["A", "Copy amount"],
  ["D", "Mark delivered"],
  ["F", "Fail"],
] as const

/** Keyboard shortcuts, for desktop. */
export function ShortcutHints() {
  return (
    <ul aria-label="Keyboard shortcuts" className="hidden flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground lg:flex">
      {SHORTCUTS.map(([key, label]) => (
        <li key={key} className="flex items-center gap-1.5">
          <Kbd>{key}</Kbd>
          {label}
        </li>
      ))}
    </ul>
  )
}
