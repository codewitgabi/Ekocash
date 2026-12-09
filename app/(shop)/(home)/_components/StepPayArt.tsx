import { CheckIcon, CreditCardIcon, HashIcon, LandmarkIcon } from "lucide-react"

import { cn } from "@/lib/utils"

const METHODS = [
  { icon: CreditCardIcon, title: "Card", body: "Visa, Mastercard, Verve" },
  { icon: HashIcon, title: "USSD", body: "Dial from any phone", selected: true },
  { icon: LandmarkIcon, title: "Bank transfer", body: "One-time account number" },
]

/** Illustration: the three payment methods, one selected. */
export function StepPayArt() {
  return (
    <ul aria-hidden="true" className="flex w-full max-w-64 flex-col gap-2">
      {METHODS.map(({ icon: Icon, title, body, selected }) => (
        <li
          key={title}
          data-art-item
          className={cn(
            "flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left",
            selected && "border-primary ring-1 ring-primary"
          )}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Icon className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">{title}</span>
            <span className="block truncate text-xs text-muted-foreground">{body}</span>
          </span>
          {selected ? <CheckIcon className="mr-1 size-4 text-link" /> : null}
        </li>
      ))}
    </ul>
  )
}
