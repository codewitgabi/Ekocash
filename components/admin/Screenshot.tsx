"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"

/** A private screenshot, loaded only when asked for. Opens full size in a new tab. */
export function Screenshot({ src, alt }: { src: string; alt: string }) {
  const [open, setOpen] = useState(false)
  const [failed, setFailed] = useState(false)

  if (!open) {
    return (
      <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => setOpen(true)}>
        Show screenshot
      </Button>
    )
  }
  if (failed) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <p role="alert" className="text-sm text-destructive">
          The screenshot couldn&apos;t be loaded.
        </p>
        <Button type="button" variant="outline" size="sm" onClick={() => setFailed(false)}>
          Try again
        </Button>
      </div>
    )
  }
  return (
    <a href={src} target="_blank" rel="noopener" className="block w-fit">
      {/* eslint-disable-next-line @next/next/no-img-element -- private, auth-checked image; not for the image optimiser */}
      <img src={src} alt={alt} onError={() => setFailed(true)} className="max-h-96 min-h-24 min-w-24 rounded-md border bg-muted" />
    </a>
  )
}
