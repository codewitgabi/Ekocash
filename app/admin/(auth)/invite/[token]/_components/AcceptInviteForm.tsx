"use client"

import { startTransition, useActionState, useState } from "react"
import { EyeIcon, EyeOffIcon } from "lucide-react"

import { FormMessage } from "@/components/common/FormMessage"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"

import { acceptInviteAction, type AcceptState } from "../actions"

export function AcceptInviteForm({ token, email, minLength }: { token: string; email: string; minLength: number }) {
  const [show, setShow] = useState(false)
  const [state, dispatch, pending] = useActionState(acceptInviteAction.bind(null, token), { error: null } satisfies AcceptState)
  const invalid = (name: AcceptState["field"]) => state.field === name || undefined

  return (
    // Submitted by hand so the passwords aren't wiped after an error.
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const formData = new FormData(event.currentTarget)
        startTransition(() => dispatch(formData))
      }}
      noValidate
      className="flex flex-col gap-5"
    >
      {/* Lets password managers save the right account. */}
      <input type="email" name="username" value={email} autoComplete="username" readOnly hidden />

      <Field data-invalid={invalid("password")}>
        <FieldLabel htmlFor="password">New password</FieldLabel>
        <InputGroup className="h-10">
          <InputGroupInput
            id="password"
            name="password"
            type={show ? "text" : "password"}
            autoComplete="new-password"
            minLength={minLength}
            maxLength={128}
            aria-invalid={invalid("password")}
            aria-describedby={state.field === "password" ? "password-error" : "password-hint"}
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-sm"
              aria-label={show ? "Hide passwords" : "Show passwords"}
              aria-pressed={show}
              onClick={() => setShow((s) => !s)}
            >
              {show ? <EyeOffIcon /> : <EyeIcon />}
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
        {state.field === "password" ? (
          <FieldError id="password-error">{state.error}</FieldError>
        ) : (
          <FieldDescription id="password-hint">
            At least {minLength} characters. A few unrelated words is easy to remember.
          </FieldDescription>
        )}
      </Field>

      <Field data-invalid={invalid("confirm")}>
        <FieldLabel htmlFor="confirm">Type it again</FieldLabel>
        <InputGroup className="h-10">
          <InputGroupInput
            id="confirm"
            name="confirm"
            type={show ? "text" : "password"}
            autoComplete="new-password"
            maxLength={128}
            aria-invalid={invalid("confirm")}
            aria-describedby={state.field === "confirm" ? "confirm-error" : undefined}
          />
        </InputGroup>
        {state.field === "confirm" && <FieldError id="confirm-error">{state.error}</FieldError>}
      </Field>

      <FormMessage>{state.field ? null : state.error}</FormMessage>
      <Button type="submit" loading={pending} className="w-full">
        Set password
      </Button>
    </form>
  )
}
