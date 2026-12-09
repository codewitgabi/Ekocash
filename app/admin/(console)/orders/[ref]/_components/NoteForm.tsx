"use client"

import { useActionState } from "react"

import { FormMessage } from "@/components/common/FormMessage"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

import { note, type OrderActionState } from "../../../order-actions"

export function NoteForm({ orderRef }: { orderRef: string }) {
  const [state, action, pending] = useActionState(note.bind(null, orderRef), { error: null, done: 0 } satisfies OrderActionState)

  return (
    // Keyed by `done` so the box empties after each saved note.
    <form key={state.done} action={action} className="flex flex-col gap-2 border-t pt-3">
      <Label htmlFor="note">Add a note</Label>
      <Textarea id="note" name="note" rows={3} maxLength={500} aria-describedby="note-error" />
      <FormMessage id="note-error">{state.error}</FormMessage>
      <Button type="submit" size="sm" loading={pending} className="self-start">
        Add note
      </Button>
    </form>
  )
}
