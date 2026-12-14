"use client"

import { useState } from "react"

import { FormMessage } from "@/components/common/FormMessage"
import { Alert, AlertDescription } from "@/components/ui/alert"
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
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { FLOAT_NOTE_MAX, type FloatAccountView } from "@/lib/admin/float-types"
import { formatUnits } from "@/lib/money"

import { reconcileAccount } from "../actions"
import { useFloatForm } from "./useFloatForm"

function parseUnits(value: string): number | null {
  const raw = value.replace(/[\s,]/g, "")
  return /^\d{1,12}$/.test(raw) ? Number(raw) : null
}

/** Count the game account's balance and book any difference with a reason. */
export function ReconcileDialog({ account }: { account: FloatAccountView }) {
  const { open, setOpen, state, formAction, pending, fieldProps } = useFloatForm(reconcileAccount, "Count saved")
  const [counted, setCounted] = useState("")
  const value = parseUnits(counted)
  const difference = value === null ? null : value - account.balance
  const id = `reconcile-${account.id}`

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setCounted("")
      }}
    >
      <DialogTrigger render={<Button variant="outline" size="sm" className="self-start" />}>Count against game</DialogTrigger>
      <DialogContent>
        <form action={formAction} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Count {account.label}</DialogTitle>
            <DialogDescription>
              Open the game account and enter the balance it shows. We expect{" "}
              <span className="data font-medium text-foreground">{formatUnits(account.balance)}</span>.
            </DialogDescription>
          </DialogHeader>

          {account.deliveringCount > 0 && (
            <Alert>
              <AlertDescription>
                {account.deliveringCount === 1 ? "1 order is" : `${account.deliveringCount} orders are`} being delivered from this account.
                If any were already sent in the game, the balance there will be lower. Best to count once they&apos;re marked delivered.
              </AlertDescription>
            </Alert>
          )}

          <input type="hidden" name="account" value={account.id} />
          <input type="hidden" name="expected" value={account.balance} />

          <Field data-invalid={state.field === "counted" || undefined}>
            <FieldLabel htmlFor={`${id}-counted`}>Balance in the game</FieldLabel>
            <Input
              id={`${id}-counted`}
              name="counted"
              inputMode="numeric"
              autoComplete="off"
              className="data"
              value={counted}
              onChange={(event) => setCounted(event.target.value)}
              {...fieldProps("counted", `${id}-difference`)}
            />
            <FieldDescription id={`${id}-difference`} aria-live="polite">
              {difference === null
                ? "Whole numbers only."
                : difference === 0
                  ? "Matches. Nothing to adjust."
                  : difference > 0
                    ? `${formatUnits(difference)} more than expected. This will be added as an adjustment.`
                    : `${formatUnits(-difference)} less than expected. This will be taken off as an adjustment.`}
            </FieldDescription>
          </Field>

          {difference !== null && difference !== 0 && (
            <Field data-invalid={state.field === "reason" || undefined}>
              <FieldLabel htmlFor={`${id}-reason`}>Why is it different?</FieldLabel>
              <Textarea
                id={`${id}-reason`}
                name="reason"
                rows={3}
                maxLength={FLOAT_NOTE_MAX}
                defaultValue={state.values?.reason}
                {...fieldProps("reason")}
              />
            </Field>
          )}

          <FormMessage id="float-form-error">{state.error}</FormMessage>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" loading={pending}>
              {difference ? "Save and adjust" : "Save count"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
