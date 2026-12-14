"use client"

import { startTransition, useActionState, useState } from "react"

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
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { toast } from "@/components/ui/toast"
import { formatKobo } from "@/lib/money"

import { recordRefundAction, type RefundFormState } from "../actions"

/** For a refund made by hand in the Flutterwave dashboard: closes it here with its ID. */
export function RecordRefundDialog({ orderRef, amountKobo }: { orderRef: string; amountKobo: number }) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>Record refund</DialogTrigger>
      <DialogContent>
        <RecordForm orderRef={orderRef} amountKobo={amountKobo} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

function RecordForm({ orderRef, amountKobo, onDone }: { orderRef: string; amountKobo: number; onDone: () => void }) {
  const [state, dispatch, pending] = useActionState(
    async (prev: RefundFormState, formData: FormData) => {
      const result = await recordRefundAction(orderRef, prev, formData)
      if (!result.error) {
        toast.add({ title: "Refund recorded" })
        onDone()
      }
      return result
    },
    { error: null, done: 0 }
  )
  const invalid = state.field === "gatewayRef"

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
        <DialogTitle>Record the refund for {orderRef}</DialogTitle>
        <DialogDescription>
          Only if you refunded {formatKobo(amountKobo)} yourself in the Flutterwave dashboard. Refunds started here are closed automatically
          once Flutterwave confirms them.
        </DialogDescription>
      </DialogHeader>
      <Field data-invalid={invalid || undefined}>
        <FieldLabel htmlFor={`refund-id-${orderRef}`}>Flutterwave refund ID</FieldLabel>
        <Input
          id={`refund-id-${orderRef}`}
          name="gatewayRef"
          autoComplete="off"
          spellCheck={false}
          maxLength={64}
          className="data"
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? `refund-id-${orderRef}-error` : `refund-id-${orderRef}-hint`}
        />
        {invalid ? (
          <FieldError id={`refund-id-${orderRef}-error`}>{state.error}</FieldError>
        ) : (
          <FieldDescription id={`refund-id-${orderRef}-hint`}>From Transactions › Refunds in the Flutterwave dashboard.</FieldDescription>
        )}
      </Field>
      <FormMessage>{invalid ? null : state.error}</FormMessage>
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" loading={pending}>
          Mark refunded
        </Button>
      </DialogFooter>
    </form>
  )
}
