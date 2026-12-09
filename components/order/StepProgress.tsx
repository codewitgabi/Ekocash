import { CheckIcon } from "lucide-react"

import { cn } from "@/lib/utils"

const STEPS = ["Package", "Username", "Pay", "Delivery"] as const

export type BuyStep = (typeof STEPS)[number]

/** "1 Package · 2 Username · 3 Pay · 4 Delivery" with the current step marked. */
export function StepProgress({ current, className }: { current: BuyStep; className?: string }) {
  const currentIndex = STEPS.indexOf(current)

  return (
    <nav aria-label="Order progress" className={className}>
      <ol className="flex items-center gap-2 text-sm">
        {STEPS.map((step, i) => {
          const done = i < currentIndex
          const active = i === currentIndex
          return (
            <li key={step} className="flex flex-1 items-center gap-2 last:flex-none">
              <span
                aria-current={active ? "step" : undefined}
                className={cn("flex items-center gap-2", active ? "text-foreground" : "text-muted-foreground")}
              >
                <span
                  className={cn(
                    "data flex size-7 shrink-0 items-center justify-center rounded-full text-xs",
                    done && "bg-brand text-brand-foreground",
                    active && "bg-primary text-primary-foreground",
                    !done && !active && "bg-muted"
                  )}
                >
                  {done ? <CheckIcon aria-hidden="true" className="size-3.5" /> : i + 1}
                </span>
                <span className={cn(!active && "max-sm:sr-only", "font-medium")}>
                  {step}
                  {done && <span className="sr-only"> (done)</span>}
                </span>
              </span>
              {i < STEPS.length - 1 && <span aria-hidden="true" className="h-px flex-1 bg-border" />}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
