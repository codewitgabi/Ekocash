"use client"

import * as React from "react"
import Link from "next/link"
import { MailCheckIcon } from "lucide-react"

import { Turnstile } from "@/components/common/Turnstile"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

import { emailOrderLink, type TrackState } from "../actions"

const inputClass = "h-12 rounded-xl px-4 text-base md:text-base"

/** Order ref + email → a link by email. Never shows status from the ref alone. */
export function TrackForm() {
  const [state, action, pending] = React.useActionState<TrackState, FormData>(emailOrderLink, { errors: {}, attempt: 0 })
  const { errors } = state

  if (state.sentTo) {
    return (
      <div role="status" className="flex flex-col items-start gap-4 rounded-3xl bg-muted px-6 py-8">
        <span className="flex size-12 items-center justify-center rounded-full bg-success-soft">
          <MailCheckIcon aria-hidden="true" className="size-6 text-success" />
        </span>
        <h2 className="font-heading text-3xl tracking-tight">Check your email</h2>
        <p className="text-pretty text-muted-foreground">
          If that order was placed with <span className="text-foreground">{state.sentTo}</span>, we&apos;ve sent a link to it.
          It can take a minute to arrive; check your spam folder too.
        </p>
        <p className="text-sm text-muted-foreground">
          No email?{" "}
          <Link href="/support" className="text-link underline underline-offset-4">
            Contact support
          </Link>
          .
        </p>
      </div>
    )
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    React.startTransition(() => action(data))
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <FieldGroup className="gap-6">
        <Field data-invalid={!!errors.orderRef || undefined}>
          <FieldLabel htmlFor="orderRef">Order ref</FieldLabel>
          <Input
            id="orderRef"
            name="orderRef"
            placeholder="EK-7QX2MP"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={!!errors.orderRef || undefined}
            aria-describedby={errors.orderRef ? "orderRef-error" : "orderRef-hint"}
            className={`data ${inputClass} uppercase placeholder:normal-case`}
          />
          {errors.orderRef ? (
            <FieldError id="orderRef-error">{errors.orderRef}</FieldError>
          ) : (
            <FieldDescription id="orderRef-hint">It&apos;s in your order confirmation email.</FieldDescription>
          )}
        </Field>
        <Field data-invalid={!!errors.email || undefined}>
          <FieldLabel htmlFor="email">Email used for the order</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            aria-invalid={!!errors.email || undefined}
            aria-describedby={errors.email ? "email-error" : undefined}
            className={inputClass}
          />
          {errors.email && <FieldError id="email-error">{errors.email}</FieldError>}
        </Field>
      </FieldGroup>

      <Turnstile resetKey={state.attempt} />

      <p role="alert" className="text-sm text-destructive empty:hidden">
        {state.formError}
      </p>

      <Button type="submit" size="lg" loading={pending} className="w-full rounded-full">
        Email me a link
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Have an account?{" "}
        <Link href="/login?next=/account/orders" className="text-link underline underline-offset-4">
          Log in
        </Link>{" "}
        to see all your orders.
      </p>
    </form>
  )
}
