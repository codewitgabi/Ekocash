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
import type { OrderActions } from "@/lib/admin/order-actions"
import { formatKobo } from "@/lib/money"

import { dispute, refund, requeue, type OrderActionState } from "../actions"

type Props = { orderRef: string; username: string; actions: OrderActions; refundKobo: number }

/** Requeue, Refund and Mark disputed, when the order's status allows them. */
export function OrderActionsBar({ orderRef, username, actions, refundKobo }: Props) {
  if (!actions.requeue && !actions.refund && !actions.dispute) return null

  return (
    <div className="flex flex-wrap gap-2">
      {actions.requeue && (
        <ConfirmAction
          trigger="Requeue"
          title="Put back in the delivery queue?"
          description={
            <>
              An operator will deliver to <span className="data">{username}</span> again. Check the username with the customer
              first if that was the problem.
            </>
          }
          confirm="Requeue"
          success="Back in the queue"
          action={requeue.bind(null, orderRef)}
        />
      )}
      {actions.dispute && (
        <ConfirmAction
          trigger="Mark disputed"
          title="Mark this order disputed?"
          description="Use this when the customer says they didn't get what they paid for, or opens a chargeback."
          confirm="Mark disputed"
          success="Marked disputed"
          reason={{ label: "What is the customer disputing?" }}
          action={dispute.bind(null, orderRef)}
        />
      )}
      {actions.refund && (
        <ConfirmAction
          trigger="Refund"
          title={`Refund ${formatKobo(refundKobo)}?`}
          description={`The full ${formatKobo(refundKobo)} goes back to the customer's original payment method through Flutterwave. This can't be undone.`}
          confirm={`Refund ${formatKobo(refundKobo)}`}
          success="Refund started"
          destructive
          reason={{ label: "Why are you refunding?" }}
          action={refund.bind(null, orderRef)}
        />
      )}
    </div>
  )
}

function ConfirmAction({
  trigger,
  title,
  description,
  confirm,
  success,
  destructive,
  reason,
  action,
}: {
  trigger: string
  title: string
  description: React.ReactNode
  confirm: string
  success: string
  destructive?: boolean
  reason?: { label: string }
  action: (prev: OrderActionState, formData: FormData) => Promise<OrderActionState>
}) {
  const reasonId = useId()
  const [open, setOpen] = useState(false)
  const [state, formAction, pending] = useActionState(async (prev: OrderActionState, formData: FormData) => {
    const result = await action(prev, formData)
    if (!result.error) {
      setOpen(false)
      toast.add({ title: success })
    }
    return result
  }, { error: null, done: 0 })

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant={destructive ? "destructive" : "outline"} size="sm" />}>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <form action={formAction} className="flex flex-col gap-4">
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          {reason && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={reasonId}>{reason.label}</Label>
              <Textarea id={reasonId} name="reason" rows={3} maxLength={300} />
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
