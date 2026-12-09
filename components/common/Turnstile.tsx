"use client"

import * as React from "react"
import Script from "next/script"
import { useTheme } from "next-themes"

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string
  reset: (id: string) => void
  remove: (id: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

/**
 * Cloudflare Turnstile check. The widget adds a hidden
 * `cf-turnstile-response` field to the surrounding form. Change `resetKey`
 * after each submit: a token works only once. Renders nothing without
 * NEXT_PUBLIC_TURNSTILE_SITE_KEY.
 */
export function Turnstile({ resetKey }: { resetKey?: unknown }) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const widgetRef = React.useRef<string | null>(null)
  const [ready, setReady] = React.useState(() => typeof window !== "undefined" && !!window.turnstile)
  const { resolvedTheme } = useTheme()

  React.useEffect(() => {
    const el = containerRef.current
    if (!SITE_KEY || !ready || !el || !window.turnstile) return
    const id = window.turnstile.render(el, {
      sitekey: SITE_KEY,
      theme: resolvedTheme === "dark" ? "dark" : "light",
      size: "flexible",
    })
    widgetRef.current = id
    return () => {
      window.turnstile?.remove(id)
      widgetRef.current = null
    }
  }, [ready, resolvedTheme])

  React.useEffect(() => {
    if (widgetRef.current) window.turnstile?.reset(widgetRef.current)
  }, [resetKey])

  if (!SITE_KEY) return null

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={() => setReady(true)}
      />
      <div ref={containerRef} className="min-h-[65px] w-full" />
    </>
  )
}
