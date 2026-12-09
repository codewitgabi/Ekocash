"use client"

import { useState } from "react"
import { useFormStatus } from "react-dom"
import { CopyIcon, DownloadIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { toast } from "@/components/ui/toast"

import { continueAfterSetup } from "../actions"

/** Shown once, straight after setup. Continue unlocks after they're saved. */
export function BackupCodes({ codes }: { codes: string[] }) {
  const [saved, setSaved] = useState(false)
  const text = codes.join("\n")

  async function copyAll() {
    try {
      await navigator.clipboard.writeText(text)
      toast.add({ title: "Backup codes copied" })
    } catch {
      toast.add({ title: "Couldn't copy", description: "Download them instead." })
    }
  }

  function download() {
    const file = new Blob([`Backup codes. Each one works once.\n\n${text}\n`], { type: "text/plain" })
    const url = URL.createObjectURL(file)
    const link = Object.assign(document.createElement("a"), { href: url, download: "backup-codes.txt" })
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section aria-labelledby="backup-heading" className="flex flex-col gap-5">
      <div>
        <h2 id="backup-heading" className="text-lg font-semibold tracking-tight">
          Save your backup codes
        </h2>
        <p className="mt-1 text-sm text-pretty text-muted-foreground">
          If you lose your phone, sign in with one of these instead. Each code works once. Keep them somewhere safe: we
          won&apos;t show them again.
        </p>
      </div>

      <ul className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg border bg-muted/40 p-4">
        {codes.map((code) => (
          <li key={code} className="data text-sm">
            {code}
          </li>
        ))}
      </ul>

      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={copyAll} className="flex-1">
          <CopyIcon data-icon="inline-start" />
          Copy
        </Button>
        <Button type="button" variant="outline" onClick={download} className="flex-1">
          <DownloadIcon data-icon="inline-start" />
          Download
        </Button>
      </div>

      <form action={continueAfterSetup} className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Checkbox id="saved" checked={saved} onCheckedChange={(checked) => setSaved(checked === true)} />
          <Label htmlFor="saved">I&apos;ve saved my backup codes</Label>
        </div>
        <ContinueButton disabled={!saved} />
      </form>
    </section>
  )
}

function ContinueButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" disabled={disabled} loading={pending} className="w-full">
      Continue
    </Button>
  )
}
