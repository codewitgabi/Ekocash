"use client"

import { useActionState, useState } from "react"
import { EyeIcon, EyeOffIcon } from "lucide-react"

import { FormMessage } from "@/components/common/FormMessage"
import { Turnstile } from "@/components/common/Turnstile"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"

import { staffLogin } from "../actions"

/** Work email + password + security check. */
export function StaffLoginForm({ notice }: { notice: string | null }) {
  const [state, action, pending] = useActionState(staffLogin, { email: "", attempt: 0, error: notice ?? undefined })
  const [showPassword, setShowPassword] = useState(false)
  const emailInvalid = state.field === "email"
  const passwordInvalid = state.field === "password"

  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      <Field data-invalid={emailInvalid || undefined}>
        <FieldLabel htmlFor="email">Work email</FieldLabel>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          defaultValue={state.email}
          aria-invalid={emailInvalid || undefined}
          aria-describedby={emailInvalid ? "email-error" : undefined}
          className="h-10"
        />
        {emailInvalid && <FieldError id="email-error">{state.error}</FieldError>}
      </Field>

      <Field data-invalid={passwordInvalid || undefined}>
        <FieldLabel htmlFor="password">Password</FieldLabel>
        <InputGroup className="h-10">
          <InputGroupInput
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            aria-invalid={passwordInvalid || undefined}
            aria-describedby={passwordInvalid ? "password-error" : undefined}
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-sm"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((shown) => !shown)}
            >
              {showPassword ? <EyeOffIcon /> : <EyeIcon />}
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
        {passwordInvalid && <FieldError id="password-error">{state.error}</FieldError>}
      </Field>

      <Turnstile resetKey={state.attempt} />

      <FormMessage>{state.field ? null : state.error}</FormMessage>

      <Button type="submit" loading={pending} className="w-full">
        Continue
      </Button>
    </form>
  )
}
