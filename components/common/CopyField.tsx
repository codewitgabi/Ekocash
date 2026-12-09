"use client"

import { useState } from "react"
import { CheckIcon, CopyIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"

/** A value in the data style with a copy button. `copyValue` defaults to `value`. */
export function CopyField({
  label,
  value,
  copyValue,
  className,
  valueClassName,
}: {
  label: string
  value: React.ReactNode
  copyValue: string
  className?: string
  valueClassName?: string
}) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(copyValue)
      setCopied(true)
      toast.add({ title: `${label} copied` })
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.add({ title: "Couldn't copy", description: "Press and hold the text to copy it instead." })
    }
  }

  return (
    <div className={cn("flex items-center justify-between gap-3", className)}>
      <div className="min-w-0">
        <span className="block text-sm text-muted-foreground">{label}</span>
        <span className={cn("data block [overflow-wrap:anywhere]", valueClassName)}>{value}</span>
      </div>
      <Button type="button" variant="outline" onClick={copy} className="h-11 shrink-0 rounded-full px-4">
        {copied ? <CheckIcon data-icon="inline-start" /> : <CopyIcon data-icon="inline-start" />}
        {copied ? "Copied" : "Copy"}
        <span className="sr-only"> {label.toLowerCase()}</span>
      </Button>
    </div>
  )
}
