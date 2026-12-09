"use client"

import { useState } from "react"
import { CheckIcon, CopyIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { INVITE_HOURS_LABEL } from "./invite-copy"

/** The one-time invite link, with a copy button. Shown once: it isn't stored. */
export function InviteLink({ path, email }: { path: string; email: string }) {
  const [copied, setCopied] = useState(false)
  const url = typeof window === "undefined" ? path : `${window.location.origin}${path}`

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-pretty">
        Send this link to <span className="font-medium">{email}</span>. It works once and expires in {INVITE_HOURS_LABEL}. It
        won&apos;t be shown again, but you can make a new one from the staff page.
      </p>
      <div className="flex items-stretch gap-2">
        <code className="data min-w-0 flex-1 rounded-md border bg-muted px-3 py-2 text-xs [overflow-wrap:anywhere]">{url}</code>
        <Button type="button" variant="outline" onClick={copy} className="shrink-0 self-start">
          {copied ? <CheckIcon data-icon="inline-start" /> : <CopyIcon data-icon="inline-start" />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
    </div>
  )
}
