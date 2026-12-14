"use client"

import { startTransition, useActionState, useState } from "react"

import type { ConfirmActionState } from "@/components/admin/ConfirmActionDialog"
import { FormMessage } from "@/components/common/FormMessage"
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
import { FieldLegend, FieldSet } from "@/components/ui/field"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import { formatKobo } from "@/lib/money"

import { resolveDisputeAction } from "../actions"

type Result = "delivered" | "refunded" | "chargeback_lost"

/** Closes the dispute: kept as delivered, refunded, or chargeback lost. */
export function ResolveDisputeDialog({ orderRef, delivered, refundKobo }: { orderRef: string; delivered: boolean; refundKobo: number }) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" />}>Close dispute</DialogTrigger>
      <DialogContent>
        <ResolveForm orderRef={orderRef} delivered={delivered} refundKobo={refundKobo} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

function ResolveForm({
  orderRef,
  delivered,
  refundKobo,
  onDone,
}: {
  orderRef: string
  delivered: boolean
  refundKobo: number
  onDone: () => void
}) {
  const [result, setResult] = useState<Result>(delivered ? "delivered" : "refunded")
  const [state, dispatch, pending] = useActionState(
    async (prev: ConfirmActionState, formData: FormData) => {
      const next = await resolveDisputeAction(orderRef, prev, formData)
      if (!next.error) {
        toast.add({ title: result === "refunded" ? "Dispute closed. Refund started" : "Dispute closed" })
        onDone()
      }
      return next
    },
    { error: null, done: 0 }
  )

  const options: { value: Result; title: string; text: string; disabled?: boolean }[] = [
    {
      value: "delivered",
      title: "Customer got it",
      text: delivered
        ? "The evidence shows it was delivered. Back to Delivered; no money moves."
        : "Not possible: this order was never delivered.",
      disabled: !delivered,
    },
    {
      value: "refunded",
      title: `Refund ${formatKobo(refundKobo)}`,
      text: "Sent back to the card or account that paid, through Flutterwave. Can't be undone.",
    },
    {
      value: "chargeback_lost",
      title: "Chargeback lost",
      text: "The bank already took the money back. Records it as refunded; nothing more is sent.",
    },
  ]
  const confirm =
    result === "delivered" ? "Keep as delivered" : result === "refunded" ? `Refund ${formatKobo(refundKobo)}` : "Record chargeback"

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const formData = new FormData(event.currentTarget)
        startTransition(() => dispatch(formData))
      }}
      className="flex flex-col gap-5"
    >
      <DialogHeader>
        <DialogTitle>Close the dispute on {orderRef}</DialogTitle>
        <DialogDescription>The customer sees the new status on their order page.</DialogDescription>
      </DialogHeader>

      <FieldSet>
        <FieldLegend variant="label">How did it end?</FieldLegend>
        <input type="hidden" name="result" value={result} />
        <RadioGroup value={result} onValueChange={(v) => setResult(v as Result)} className="gap-3">
          {options.map((o) => (
            <div key={o.value} className="flex items-start gap-3">
              <RadioGroupItem id={`${orderRef}-${o.value}`} value={o.value} disabled={o.disabled} className="mt-0.5" />
              <Label
                htmlFor={`${orderRef}-${o.value}`}
                className="flex flex-col items-start gap-0.5 font-normal data-[disabled]:opacity-60"
              >
                <span className="font-medium">{o.title}</span>
                <span className="text-muted-foreground">{o.text}</span>
              </Label>
            </div>
          ))}
        </RadioGroup>
      </FieldSet>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${orderRef}-resolve-note`}>What you found</Label>
        <Textarea id={`${orderRef}-resolve-note`} name="reason" rows={3} maxLength={300} />
      </div>

      <FormMessage>{state.error}</FormMessage>
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" variant={result === "delivered" ? "default" : "destructive"} loading={pending}>
          {confirm}
        </Button>
      </DialogFooter>
    </form>
  )
}
