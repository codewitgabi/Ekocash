"use client"

import { useActionState, useState } from "react"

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
import { Field, FieldDescription, FieldError, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { toast } from "@/components/ui/toast"

import { closeShop, type CloseShopState } from "../actions"

/** Close the shop: when it reopens, and whether orders queue or stop meanwhile. */
export function CloseShopDialog() {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState(async (prev: CloseShopState, formData: FormData) => {
    const result = await closeShop(prev, formData)
    if (!result.error) {
      setOpen(false)
      toast.add({ title: "The shop is closed" })
    }
    return result
  }, { error: null })

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" className="w-full sm:w-auto" />}>Close the shop</DialogTrigger>
      <DialogContent>
        <form
          action={action}
          className="flex flex-col gap-5"
        >
          <DialogHeader>
            <DialogTitle>Close the shop</DialogTitle>
            <DialogDescription>Customers see a notice until you reopen. You can reopen any time.</DialogDescription>
          </DialogHeader>

          <Field data-invalid={state.field === "reopens" || undefined}>
            <FieldLabel htmlFor="reopens">Back when?</FieldLabel>
            <Input
              id="reopens"
              name="reopens"
              placeholder="Monday at 9am"
              defaultValue={state.reopens}
              maxLength={60}
              autoComplete="off"
              aria-invalid={state.field === "reopens" || undefined}
              aria-describedby={state.field === "reopens" ? "reopens-error" : "reopens-hint"}
            />
            {state.field === "reopens" ? (
              <FieldError id="reopens-error">{state.error}</FieldError>
            ) : (
              <FieldDescription id="reopens-hint">Shown to customers as “We&apos;re back Monday at 9am”.</FieldDescription>
            )}
          </Field>

          <FieldSet>
            <FieldLegend variant="label">While closed</FieldLegend>
            <RadioGroup key={state.ordering} name="ordering" defaultValue={state.ordering ?? "queue"} className="gap-3">
              <div className="flex items-start gap-3">
                <RadioGroupItem id="ordering-queue" value="queue" className="mt-0.5" />
                <Label htmlFor="ordering-queue" className="flex flex-col items-start gap-0.5 font-normal">
                  <span className="font-medium">Keep taking orders</span>
                  <span className="text-muted-foreground">They&apos;re delivered when you reopen.</span>
                </Label>
              </div>
              <div className="flex items-start gap-3">
                <RadioGroupItem id="ordering-block" value="block" className="mt-0.5" />
                <Label htmlFor="ordering-block" className="flex flex-col items-start gap-0.5 font-normal">
                  <span className="font-medium">Stop new orders</span>
                  <span className="text-muted-foreground">Customers can&apos;t buy until you reopen.</span>
                </Label>
              </div>
            </RadioGroup>
          </FieldSet>

          <FormMessage>{state.field ? null : state.error}</FormMessage>

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" loading={pending}>
              Close the shop
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
