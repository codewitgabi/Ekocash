"use client"

import { useState } from "react"

import { FieldError } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { SUPPORT_TOPICS } from "@/lib/support-topics"
import { cn } from "@/lib/utils"

/** Payment / Delivery / Refund / Other, as tappable chips. */
export function TopicPicker({ error }: { error?: string }) {
  const [topic, setTopic] = useState("")

  return (
    <fieldset aria-describedby={error ? "topic-error" : undefined} className="flex flex-col gap-3">
      <legend className="mb-3 text-sm font-medium">What&apos;s it about?</legend>
      <input type="hidden" name="topic" value={topic} />
      <RadioGroup value={topic} onValueChange={(value) => setTopic(String(value))} className="flex flex-wrap gap-2">
        {SUPPORT_TOPICS.map((name) => (
          <label
            key={name}
            className={cn(
              "flex h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-medium transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              topic === name ? "border-primary bg-primary/10" : "hover:bg-muted",
              error && !topic && "border-destructive"
            )}
          >
            <RadioGroupItem value={name} className="mr-2" />
            {name}
          </label>
        ))}
      </RadioGroup>
      {error && <FieldError id="topic-error">{error}</FieldError>}
    </fieldset>
  )
}
