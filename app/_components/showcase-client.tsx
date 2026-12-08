"use client"

import * as React from "react"
import { InfoIcon, MoonIcon, SunIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

/** Light / Dark segmented switch. Toggles the `.dark` class on <html>. */
export function ThemeToggle({ className }: { className?: string }) {
  const [dark, setDark] = React.useState(false)

  function choose(next: boolean) {
    setDark(next)
    document.documentElement.classList.toggle("dark", next)
  }

  return (
    <div
      role="group"
      aria-label="Colour mode"
      className={cn(
        "inline-flex rounded-full border bg-card p-1 shadow-xs",
        className
      )}
    >
      {[
        { label: "Light", value: false, Icon: SunIcon },
        { label: "Dark", value: true, Icon: MoonIcon },
      ].map(({ label, value, Icon }) => (
        <button
          key={label}
          type="button"
          aria-pressed={dark === value}
          onClick={() => choose(value)}
          className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-foreground aria-pressed:text-background"
        >
          <Icon className="size-4" aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  )
}

/** Primary button that shows the loading state for 2s when pressed. */
export function LoadingDemo() {
  const [loading, setLoading] = React.useState(false)

  function verify() {
    setLoading(true)
    window.setTimeout(() => setLoading(false), 2000)
  }

  return (
    <Button size="lg" loading={loading} onClick={verify} className="min-w-44">
      {loading ? "Verifying…" : "Verify payment"}
    </Button>
  )
}

/** Fires a sample toast through the shared toast manager. */
export function ToastDemo() {
  return (
    <Button
      variant="outline"
      onClick={() =>
        toast.add({
          title: "Order placed",
          description: "[UNITS] Game Naira is on its way to [USERNAME].",
          type: "success",
        })
      }
    >
      Show toast
    </Button>
  )
}

/**
 * Icon button with a tooltip. Lives in a client file on purpose: passing
 * `render={<Button />}` from a Server Component renders <Button> on the server
 * first, so the trigger's children (the icon) never reach it.
 */
export function TooltipDemo() {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button variant="ghost" size="icon" aria-label="About delivery times" />
        }
      >
        <InfoIcon />
      </TooltipTrigger>
      <TooltipContent>Most orders arrive in under 5 minutes.</TooltipContent>
    </Tooltip>
  )
}
