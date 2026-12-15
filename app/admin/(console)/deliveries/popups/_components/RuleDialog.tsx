"use client"

import { startTransition, useActionState, useState } from "react"

import { FormMessage } from "@/components/common/FormMessage"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
import { Label } from "@/components/ui/label"
import { toast } from "@/components/ui/toast"
import type { PopupRuleBody } from "@/lib/admin/popup-types"

import { saveRule, type RuleFormState } from "../actions"
import { RuleFields } from "./RuleFields"

type Props = {
  trigger: string
  title: string
  /** The rule being edited; none when adding. */
  id?: string
  /** Where the fields start: a saved rule, or a suggestion from a pop-up. */
  initial?: PopupRuleBody
  active?: boolean
}

/** Adds or edits a pop-up rule. */
export function RuleDialog({ trigger, title, ...form }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" variant={form.id ? "outline" : "default"} />}>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
        {/* Mounted only while open, so each opening starts from the saved values. */}
        <RuleForm title={title} {...form} onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

function RuleForm({ title, id, initial, active = true, onSaved }: Omit<Props, "trigger"> & { onSaved: () => void }) {
  const kept = { allow_sensitive: initial?.allow_sensitive, requires_setting: initial?.requires_setting }
  const [state, dispatch, pending] = useActionState(
    async (prev: RuleFormState, formData: FormData) => {
      const result = await saveRule(id ?? null, kept, prev, formData)
      if (!result.error) {
        toast.add({ title: "Rule saved. It's used from the next send" })
        onSaved()
      }
      return result
    },
    { error: null, done: 0 }
  )

  return (
    // Submitted by hand so React doesn't reset the fields after an error.
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const formData = new FormData(event.currentTarget)
        startTransition(() => dispatch(formData))
      }}
      className="flex min-w-0 flex-col gap-5"
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>Tells the system what a pop-up is and how to close it.</DialogDescription>
      </DialogHeader>

      <RuleFields initial={initial} state={state} />

      <Label className="font-normal">
        <Checkbox name="active" defaultChecked={active} />
        Use this rule
      </Label>

      <FormMessage>{state.field ? null : state.error}</FormMessage>
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" loading={pending}>
          Save rule
        </Button>
      </DialogFooter>
    </form>
  )
}
