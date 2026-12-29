"use client"

import { useState, useTransition } from "react"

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
import type { Currency } from "@/lib/money"

import { cancelOrder } from "../actions"

/** "Cancel order" link, with a confirm step. */
export function CancelOrder({ orderRef, currency }: { orderRef: string; currency: Currency }) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="link" className="h-11 self-center px-0 text-muted-foreground" />}>
        Cancel order
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel this order?</AlertDialogTitle>
          <AlertDialogDescription>
            You haven&apos;t paid yet, so nothing is charged.{" "}
            {currency === "NGN"
              ? "If you've already sent a bank transfer, don't cancel: wait for it to confirm instead."
              : "If you've just approved a mobile money payment, don't cancel: wait for it to confirm instead."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel>Keep order</AlertDialogCancel>
          <Button
            variant="destructive"
            loading={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await cancelOrder(orderRef)
                setError(result.error)
              })
            }
          >
            Cancel order
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
