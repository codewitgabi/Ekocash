"use client"

import { useState } from "react"
import { CheckIcon, CopyIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { INVITE_HOURS_LABEL } from "./invite-copy"

/** The one-time invite link, with a copy button. Shown once: it isn't stored. */
export function InviteLink({ url, email, emailSent }: { url: string; email: string; emailSent: boolean }) {
  const [copied, setCopied] = useState(false)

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
        {emailSent ? (
          <>
            We&apos;ve emailed the link to <span className="font-medium">{email}</span>. You can also copy it below.
          </>
        ) : (
          <>
            The invite email didn&apos;t send, so send this link to <span className="font-medium">{email}</span> yourself.
          </>
        )}{" "}
        It works once and expires in {INVITE_HOURS_LABEL}. It won&apos;t be shown again, but you can make a new one from the staff
        page.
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
