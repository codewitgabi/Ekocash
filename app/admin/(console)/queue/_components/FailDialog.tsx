"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Kbd } from "@/components/ui/kbd"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { actingOn } from "@/lib/admin/console-events"
import { FAIL_REASONS, type QueueOrder } from "@/lib/admin/queue-types"

import { fail, type QueueActionResult } from "../actions"

/** Mark the delivery failed, with a reason (and a note for "Something else"). */
export function FailDialog({
  order,
  open,
  onOpenChange,
  pending,
  run,
}: {
  order: QueueOrder
  open: boolean
  onOpenChange: (open: boolean) => void
  pending: boolean
  run: (action: () => Promise<QueueActionResult>, success?: string) => Promise<boolean>
}) {
  const [reason, setReason] = useState("")
  const [error, setError] = useState<string | null>(null)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    if (!data.get("reason")) return setError("Pick what went wrong.")
    if (data.get("reason") === "other" && !String(data.get("note") ?? "").trim()) return setError("Say what went wrong.")
    setError(null)
    data.set("ref", order.ref)
    if (
      await run(
        actingOn(order.ref, () => fail(data)),
        "Marked failed"
      )
    )
      onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button variant="outline" className="text-destructive" />}>
        Fail
        <Kbd className="ml-1 hidden lg:inline-flex">F</Kbd>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Mark delivery failed</DialogTitle>
            <DialogDescription>
              <span className="data">{order.username}</span> · <span className="data">{order.ref}</span>. The customer is told there&apos;s
              a delivery problem and an admin follows up.
            </DialogDescription>
          </DialogHeader>

          <Field>
            <FieldLabel htmlFor="reason">What went wrong?</FieldLabel>
            <NativeSelect
              id="reason"
              name="reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="w-full [&_select]:h-10"
            >
              <NativeSelectOption value="" disabled>
                Pick a reason
              </NativeSelectOption>
              {FAIL_REASONS.map((r) => (
                <NativeSelectOption key={r.value} value={r.value}>
                  {r.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>

          <Field>
            <FieldLabel htmlFor="note">
              Note {reason !== "other" && <span className="font-normal text-muted-foreground">(optional)</span>}
            </FieldLabel>
            <Textarea id="note" name="note" maxLength={300} rows={3} />
          </Field>

          {error && <FieldError>{error}</FieldError>}

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" variant="destructive" loading={pending}>
              Mark failed
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
