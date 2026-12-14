"use client"

import * as React from "react"

import { Turnstile } from "@/components/common/Turnstile"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

import { sendSupportMessage, type SupportField, type SupportState } from "../actions"
import { TicketSent } from "./TicketSent"
import { TopicPicker } from "./TopicPicker"

const inputClass = "h-12 rounded-xl px-4 text-base md:text-base"

/** Email, optional order ref, topic and message, then the security check. */
export function SupportForm({ defaultEmail, defaultOrderRef }: { defaultEmail: string; defaultOrderRef: string }) {
  const [state, action, pending] = React.useActionState<SupportState, FormData>(sendSupportMessage, { errors: {}, attempt: 0 })
  const [sentAgain, setSentAgain] = React.useState<string | null>(null)
  const { errors } = state
  const invalid = (field: SupportField) => (errors[field] ? { "aria-invalid": true as const, "aria-describedby": `${field}-error` } : {})

  if (state.ticketId && state.ticketId !== sentAgain) {
    return <TicketSent ticketId={state.ticketId} onSendAnother={() => setSentAgain(state.ticketId!)} />
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    React.startTransition(() => action(data))
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-8">
      <FieldGroup className="gap-6">
        <div className="grid gap-6 sm:grid-cols-2">
          <Field data-invalid={!!errors.email || undefined}>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              defaultValue={defaultEmail}
              className={inputClass}
              {...invalid("email")}
            />
            {errors.email && <FieldError id="email-error">{errors.email}</FieldError>}
          </Field>
          <Field data-invalid={!!errors.orderRef || undefined}>
            <FieldLabel htmlFor="orderRef">
              Order ref <span className="font-normal text-muted-foreground">(optional)</span>
            </FieldLabel>
            <Input
              id="orderRef"
              name="orderRef"
              defaultValue={defaultOrderRef}
              placeholder="EK-7QX2MP"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              className={`data ${inputClass} uppercase placeholder:normal-case`}
              {...invalid("orderRef")}
            />
            {errors.orderRef && <FieldError id="orderRef-error">{errors.orderRef}</FieldError>}
          </Field>
        </div>

        <TopicPicker error={errors.topic} />

        <Field data-invalid={!!errors.message || undefined}>
          <FieldLabel htmlFor="message">Message</FieldLabel>
          <Textarea
            id="message"
            name="message"
            rows={6}
            maxLength={2000}
            placeholder="What happened, and what would you like us to do?"
            className="min-h-36 rounded-xl px-4 py-3 text-base md:text-base"
            {...invalid("message")}
          />
          {errors.message && <FieldError id="message-error">{errors.message}</FieldError>}
        </Field>
      </FieldGroup>

      <p className="text-sm text-muted-foreground">Never include your game password or card details. We&apos;ll never ask for them.</p>

      <Turnstile resetKey={state.attempt} />

      <p role="alert" className="text-sm text-destructive empty:hidden">
        {state.formError}
      </p>

      <Button type="submit" size="lg" loading={pending} className="w-full rounded-full sm:w-auto sm:self-start sm:px-10">
        Send message
      </Button>
    </form>
  )
}
