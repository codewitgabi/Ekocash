"use client"

import { startTransition, useActionState, useState } from "react"

import { FormMessage } from "@/components/common/FormMessage"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Field, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"

import { watchOrBlock, type WatchState } from "../actions"

type Customer = { email: string; phone: string | null; username: string }

/** Watch or block the customer's email, phone and/or game username. */
export function WatchBlockDialog({ orderRef, customer }: { orderRef: string; customer: Customer }) {
  const [open, setOpen] = useState(false)
  const [kind, setKind] = useState<"watch" | "block">("watch")
  const [fields, setFields] = useState({ email: true, phone: false, username: false })
  const [state, action, pending] = useActionState(async (prev: WatchState, formData: FormData) => {
    const result = await watchOrBlock(orderRef, prev, formData)
    if (!result.error) {
      setOpen(false)
      setKind("watch")
      setFields({ email: true, phone: false, username: false })
      toast.add({ title: result.message ?? "Saved" })
    }
    return result
  }, { error: null, done: 0 })

  const options = [
    { name: "email" as const, label: "Email", value: customer.email },
    { name: "phone" as const, label: "Phone", value: customer.phone },
    { name: "username" as const, label: "Game username", value: customer.username },
  ].filter((o) => o.value)
  const id = `watch-${orderRef}`

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) {
          setKind("watch")
          setFields({ email: true, phone: false, username: false })
        }
      }}
    >
      <DialogTrigger render={<Button variant="ghost" size="sm" />}>Watch or block</DialogTrigger>
      <DialogContent>
        {/* Submitted by hand so React doesn't reset the form (and the checkboxes) after an error. */}
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const formData = new FormData(event.currentTarget)
            startTransition(() => action(formData))
          }}
          className="flex flex-col gap-5"
        >
          <input type="hidden" name="kind" value={kind} />
          {options.map((o) => fields[o.name] && <input key={o.name} type="hidden" name={o.name} value="on" />)}
          <DialogHeader>
            <DialogTitle>Watch or block this customer</DialogTitle>
            <DialogDescription>This decides what happens to their future orders. It doesn&apos;t change this one.</DialogDescription>
          </DialogHeader>

          <FieldSet data-invalid={state.field === "fields" || undefined}>
            <FieldLegend variant="label">Match on</FieldLegend>
            <div className="flex flex-col gap-3">
              {options.map((o) => (
                <div key={o.name} className="flex items-start gap-3">
                  <Checkbox
                    id={`${id}-${o.name}`}
                    checked={fields[o.name]}
                    onCheckedChange={(checked) => setFields((f) => ({ ...f, [o.name]: checked === true }))}
                    className="mt-0.5"
                  />
                  <Label htmlFor={`${id}-${o.name}`} className="flex flex-col items-start gap-0.5 font-normal">
                    <span className="font-medium">{o.label}</span>
                    <span className="data text-muted-foreground [overflow-wrap:anywhere]">{o.value}</span>
                  </Label>
                </div>
              ))}
            </div>
          </FieldSet>

          <FieldSet>
            <FieldLegend variant="label">Future orders</FieldLegend>
            <RadioGroup value={kind} onValueChange={(v) => setKind(v === "block" ? "block" : "watch")} className="gap-3">
              <div className="flex items-start gap-3">
                <RadioGroupItem id={`${id}-watch`} value="watch" className="mt-0.5" />
                <Label htmlFor={`${id}-watch`} className="flex flex-col items-start gap-0.5 font-normal">
                  <span className="font-medium">Watch</span>
                  <span className="text-muted-foreground">Hold them here for review before delivery.</span>
                </Label>
              </div>
              <div className="flex items-start gap-3">
                <RadioGroupItem id={`${id}-block`} value="block" className="mt-0.5" />
                <Label htmlFor={`${id}-block`} className="flex flex-col items-start gap-0.5 font-normal">
                  <span className="font-medium">Block</span>
                  <span className="text-muted-foreground">Stop them ordering at all.</span>
                </Label>
              </div>
            </RadioGroup>
          </FieldSet>

          <Field data-invalid={state.field === "reason" || undefined}>
            <FieldLabel htmlFor={`${id}-reason`}>Reason</FieldLabel>
            <Textarea
              id={`${id}-reason`}
              name="reason"
              rows={2}
              maxLength={300}
              aria-invalid={state.field === "reason" || undefined}
            />
          </Field>

          <FormMessage>{state.error}</FormMessage>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" variant={kind === "block" ? "destructive" : "default"} loading={pending}>
              {kind === "block" ? "Block" : "Watch"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
