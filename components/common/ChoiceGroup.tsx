"use client"

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "@/lib/utils"

export type Choice<T extends string> = { value: T; label: string; detail?: React.ReactNode }

type Props<T extends string> = {
  /** Submitted with the form under this name. */
  name: string
  legend: string
  choices: Choice<T>[]
  value: T
  onChange: (value: T) => void
  /** Shown under the legend. */
  description?: string
  className?: string
}

/** A small set of radio cards side by side, like Nigeria / Ghana or Naira / Cedis. */
export function ChoiceGroup<T extends string>({ name, legend, choices, value, onChange, description, className }: Props<T>) {
  const descriptionId = description ? `${name}-description` : undefined
  return (
    <fieldset className={cn("flex flex-col gap-3", className)} aria-describedby={descriptionId}>
      <legend className="mb-3 font-medium">{legend}</legend>
      {description && (
        <p id={descriptionId} className="-mt-2 text-sm text-muted-foreground">
          {description}
        </p>
      )}
      <RadioGroup name={name} value={value} onValueChange={(next) => onChange(next as T)} className="grid-cols-2 gap-3">
        {choices.map((choice) => (
          <label
            key={choice.value}
            className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-data-checked:border-primary has-data-checked:bg-primary/5"
          >
            <RadioGroupItem value={choice.value} />
            <span className="flex min-w-0 flex-col">
              <span className="font-medium">{choice.label}</span>
              {choice.detail && <span className="text-sm text-muted-foreground">{choice.detail}</span>}
            </span>
          </label>
        ))}
      </RadioGroup>
    </fieldset>
  )
}
