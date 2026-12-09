"use client"

import { useActionState } from "react"
import Link from "next/link"

import { Button, buttonVariants } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import { cn } from "@/lib/utils"

import { placeOrder, type ConfirmState } from "../actions"

/** The required "this is exactly my username" tick, then Edit or Continue to payment. */
export function ConfirmForm({ packageId, gameName }: { packageId: string; gameName: string }) {
  const [state, action, pending] = useActionState<ConfirmState, FormData>(placeOrder.bind(null, packageId), {
    error: null,
  })

  return (
    <form action={action} className="flex flex-col gap-6">
      <Field orientation="horizontal" data-invalid={!!state.error || undefined}>
        <Checkbox
          id="confirmed"
          name="confirmed"
          className="mt-0.5 size-5"
          aria-invalid={state.error ? true : undefined}
          aria-describedby="confirm-error"
        />
        <FieldLabel htmlFor="confirmed" className="text-base">
          This is exactly my {gameName} username
        </FieldLabel>
      </Field>

      <p id="confirm-error" role="alert" className="-mt-3 text-sm text-destructive empty:hidden">
        {state.error}
      </p>

      <div className="flex flex-col-reverse gap-3 sm:flex-row">
        <Link
          href={`/buy/${packageId}`}
          className={cn(buttonVariants({ variant: "ghost", size: "lg" }), "rounded-full sm:flex-1")}
        >
          Edit username
        </Link>
        <Button type="submit" size="lg" loading={pending} className="rounded-full sm:flex-[1.4]">
          Continue to payment
        </Button>
      </div>
    </form>
  )
}
