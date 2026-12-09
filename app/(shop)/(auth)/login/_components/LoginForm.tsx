"use client"

import { useActionState } from "react"

import { Turnstile } from "@/components/common/Turnstile"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

import { FormMessage } from "@/components/common/FormMessage"
import { requestLoginCode } from "../actions"

/** Email + security check + Continue. Sends the login code. */
export function LoginForm({ defaultEmail, next }: { defaultEmail: string; next: string | null }) {
  const [state, action, pending] = useActionState(requestLoginCode, { email: defaultEmail })
  const emailInvalid = state.field === "email"

  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      {next && <input type="hidden" name="next" value={next} />}

      <Field data-invalid={emailInvalid || undefined}>
        <FieldLabel htmlFor="email">Email address</FieldLabel>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="you@example.com"
          defaultValue={state.email}
          aria-invalid={emailInvalid || undefined}
          aria-describedby={emailInvalid ? "email-error" : undefined}
          className="h-12 rounded-xl px-4 text-base md:text-base"
        />
        {emailInvalid && <FieldError id="email-error">{state.error}</FieldError>}
      </Field>

      <Turnstile resetKey={state} />

      <FormMessage>{emailInvalid ? null : state.error}</FormMessage>

      <Button type="submit" size="lg" loading={pending} className="w-full rounded-full">
        Continue
      </Button>
    </form>
  )
}
