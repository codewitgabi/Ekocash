"use client"

import { useActionState, useId, useState } from "react"

import { FormMessage } from "@/components/common/FormMessage"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"

export type ConfirmActionState = { error: string | null; done: number }

type Props = {
  trigger: string
  triggerVariant?: "default" | "outline" | "destructive"
  title: string
  description: React.ReactNode
  confirm: string
  success: string
  destructive?: boolean
  /** Ask for a written reason, sent as `reason`. With `min`, it is required. */
  reason?: { label: string; max?: number; min?: number }
  action: (prev: ConfirmActionState, formData: FormData) => Promise<ConfirmActionState>
  /** Called after it succeeds. */
  onDone?: () => void
}

/** A button that opens a confirm dialog, runs a server action, then toasts. */
export function ConfirmActionDialog({
  trigger,
  triggerVariant,
  title,
  description,
  confirm,
  success,
  destructive,
  reason,
  action,
  onDone,
}: Props) {
  const reasonId = useId()
  const [open, setOpen] = useState(false)
  const [state, formAction, pending] = useActionState(
    async (prev: ConfirmActionState, formData: FormData) => {
      const result = await action(prev, formData)
      if (!result.error) {
        setOpen(false)
        toast.add({ title: success })
        onDone?.()
      }
      return result
    },
    { error: null, done: 0 }
  )

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant={triggerVariant ?? (destructive ? "destructive" : "outline")} size="sm" />}>
        {trigger}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <form action={formAction} className="flex flex-col gap-4">
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          {reason && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={reasonId}>{reason.label}</Label>
              <Textarea
                id={reasonId}
                name="reason"
                rows={3}
                maxLength={reason.max ?? 300}
                minLength={reason.min}
                required={reason.min !== undefined}
              />
            </div>
          )}
          <FormMessage>{state.error}</FormMessage>
          <AlertDialogFooter>
            <AlertDialogCancel render={<Button type="button" variant="outline" />}>Cancel</AlertDialogCancel>
            <Button type="submit" variant={destructive ? "destructive" : "default"} loading={pending}>
              {confirm}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
