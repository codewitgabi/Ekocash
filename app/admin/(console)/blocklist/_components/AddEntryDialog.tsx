"use client"

import { startTransition, useActionState, useState } from "react"
import { PlusIcon } from "lucide-react"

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
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"

import { addEntry, type AddEntryState } from "../actions"

/** The same options as the server's BLOCK_FIELDS (that module is server-only). */
const FIELDS = [
  { value: "email", label: "Email", placeholder: "name@example.com", inputMode: "email" },
  { value: "phone", label: "Phone", placeholder: "0803 123 4567 or 024 123 4567", inputMode: "tel" },
  { value: "username", label: "Game username", placeholder: "player_name", inputMode: "text" },
  { value: "device", label: "IP address", placeholder: "102.89.4.17", inputMode: "text" },
] as const

export function AddEntryDialog() {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" />}>
        <PlusIcon data-icon="inline-start" />
        Add
      </DialogTrigger>
      <DialogContent>
        {/* Mounted only while open, so each opening starts empty. */}
        <AddEntryForm onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

function AddEntryForm({ onSaved }: { onSaved: () => void }) {
  const [field, setField] = useState<(typeof FIELDS)[number]["value"]>("email")
  const [kind, setKind] = useState<"watch" | "block">("block")
  const [state, dispatch, pending] = useActionState(
    async (prev: AddEntryState, formData: FormData) => {
      const result = await addEntry(prev, formData)
      if (!result.error) {
        toast.add({ title: kind === "block" ? "Blocked" : "Added to the watch list" })
        onSaved()
      }
      return result
    },
    { error: null, done: 0 }
  )
  const current = FIELDS.find((f) => f.value === field)!
  const errorFor = (name: AddEntryState["field"]) => (state.field === name ? state.error : null)

  return (
    // Submitted by hand so React doesn't reset the fields after an error.
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const formData = new FormData(event.currentTarget)
        startTransition(() => dispatch(formData))
      }}
      className="flex flex-col gap-5"
    >
      <DialogHeader>
        <DialogTitle>Block or watch</DialogTitle>
        <DialogDescription>Applies to orders placed from now on. Orders already paid aren&apos;t changed.</DialogDescription>
      </DialogHeader>

      <div className="grid gap-5 sm:grid-cols-[minmax(0,12rem)_1fr]">
        <Field data-invalid={state.field === "field" || undefined}>
          <FieldLabel htmlFor="bl-add-field">Match on</FieldLabel>
          <NativeSelect id="bl-add-field" name="field" value={field} onChange={(e) => setField(e.target.value as typeof field)}>
            {FIELDS.map((f) => (
              <NativeSelectOption key={f.value} value={f.value}>
                {f.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {errorFor("field") && <FieldError>{errorFor("field")}</FieldError>}
        </Field>
        <Field data-invalid={state.field === "value" || undefined}>
          <FieldLabel htmlFor="bl-add-value">{current.label}</FieldLabel>
          <Input
            id="bl-add-value"
            name="value"
            placeholder={current.placeholder}
            inputMode={current.inputMode}
            autoComplete="off"
            spellCheck={false}
            maxLength={200}
            className="data"
            aria-invalid={state.field === "value" || undefined}
            aria-describedby={state.field === "value" ? "bl-add-value-error" : undefined}
          />
          {errorFor("value") && <FieldError id="bl-add-value-error">{errorFor("value")}</FieldError>}
        </Field>
      </div>

      <FieldSet>
        <FieldLegend variant="label">What happens to their orders</FieldLegend>
        <input type="hidden" name="kind" value={kind} />
        <RadioGroup value={kind} onValueChange={(v) => setKind(v === "watch" ? "watch" : "block")} className="gap-3">
          <div className="flex items-start gap-3">
            <RadioGroupItem id="bl-add-block" value="block" className="mt-0.5" />
            <Label htmlFor="bl-add-block" className="flex flex-col items-start gap-0.5 font-normal">
              <span className="font-medium">Block</span>
              <span className="text-muted-foreground">They can&apos;t order.</span>
            </Label>
          </div>
          <div className="flex items-start gap-3">
            <RadioGroupItem id="bl-add-watch" value="watch" className="mt-0.5" />
            <Label htmlFor="bl-add-watch" className="flex flex-col items-start gap-0.5 font-normal">
              <span className="font-medium">Watch</span>
              <span className="text-muted-foreground">Paid orders wait in Risk review before delivery.</span>
            </Label>
          </div>
        </RadioGroup>
      </FieldSet>

      <Field data-invalid={state.field === "reason" || undefined}>
        <FieldLabel htmlFor="bl-add-reason">Reason</FieldLabel>
        <Textarea
          id="bl-add-reason"
          name="reason"
          rows={2}
          maxLength={300}
          aria-invalid={state.field === "reason" || undefined}
          aria-describedby={state.field === "reason" ? "bl-add-reason-error" : undefined}
        />
        {errorFor("reason") && <FieldError id="bl-add-reason-error">{errorFor("reason")}</FieldError>}
      </Field>

      <FormMessage>{state.field ? null : state.error}</FormMessage>
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" variant={kind === "block" ? "destructive" : "default"} loading={pending}>
          {kind === "block" ? "Block" : "Watch"}
        </Button>
      </DialogFooter>
    </form>
  )
}
