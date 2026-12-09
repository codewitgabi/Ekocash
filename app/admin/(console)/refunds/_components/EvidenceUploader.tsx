"use client"

import { useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { PaperclipIcon } from "lucide-react"

import { FormMessage } from "@/components/common/FormMessage"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "@/components/ui/toast"
import { shrinkImage } from "@/lib/shrink-image"

const MAX_PDF_BYTES = 5 * 1024 * 1024

/** Screenshots are shrunk in the browser (which also strips location data); PDFs go as they are. */
export function EvidenceUploader({ orderRef }: { orderRef: string }) {
  const router = useRouter()
  const form = useRef<HTMLFormElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const id = `evidence-${orderRef}`

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const picked = data.get("file")
    if (!(picked instanceof File) || picked.size === 0) return setError("Choose a file first.")

    startTransition(async () => {
      setError(null)
      let file = picked
      try {
        if (picked.type.startsWith("image/")) {
          const shrunk = await shrinkImage(picked)
          const base = picked.name.replace(/\.[^.]+$/, "") || "screenshot"
          file = new File([shrunk], `${base}.${shrunk.type === "image/webp" ? "webp" : "jpg"}`, { type: shrunk.type })
        } else if (picked.type !== "application/pdf") {
          return setError("Use a JPG, PNG or WebP screenshot, or a PDF.")
        } else if (picked.size > MAX_PDF_BYTES) {
          return setError("That PDF is over 5 MB. Save a smaller copy and try again.")
        }
      } catch {
        return setError("That image couldn't be read. Try a different screenshot.")
      }

      const body = new FormData()
      body.set("orderRef", orderRef)
      body.set("file", file)
      body.set("note", String(data.get("note") ?? ""))
      const res = await fetch("/admin/refunds/evidence", { method: "POST", body }).catch(() => null)
      const json = (await res?.json().catch(() => null)) as { ok?: boolean; error?: string } | null
      if (!res?.ok || !json?.ok) return setError(json?.error ?? "Upload failed. Check your connection and try again.")

      form.current?.reset()
      toast.add({ title: "Evidence added" })
      router.refresh()
    })
  }

  return (
    <form ref={form} onSubmit={submit} className="flex flex-wrap items-end gap-2">
      <div className="flex min-w-56 flex-1 flex-col gap-1.5">
        <Label htmlFor={`${id}-file`} className="text-xs text-muted-foreground">
          File (screenshot or PDF, up to 5 MB)
        </Label>
        <Input id={`${id}-file`} name="file" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" className="h-9" />
      </div>
      <div className="flex min-w-48 flex-1 flex-col gap-1.5">
        <Label htmlFor={`${id}-note`} className="text-xs text-muted-foreground">
          What it shows (optional)
        </Label>
        <Input id={`${id}-note`} name="note" maxLength={200} autoComplete="off" className="h-9" />
      </div>
      <Button type="submit" variant="outline" size="sm" loading={pending} className="h-9">
        <PaperclipIcon data-icon="inline-start" />
        Add
      </Button>
      {error && (
        <div className="basis-full">
          <FormMessage>{error}</FormMessage>
        </div>
      )}
    </form>
  )
}
