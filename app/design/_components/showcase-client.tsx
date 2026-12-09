"use client"

import * as React from "react"
import { InfoIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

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
