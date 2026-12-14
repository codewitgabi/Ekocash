"use client"

import * as React from "react"

import { UsernameInput } from "@/components/common/UsernameInput"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { toast } from "@/components/ui/toast"

import { USERNAME_LABEL_MAX as LABEL_MAX } from "@/lib/username"

import { addSavedUsername, type AddUsernameField, type AddUsernameState } from "../actions"

/** Username twice (no pasting into the second box) and an optional label. */
export function AddUsernameForm() {
  const [state, action, pending] = React.useActionState<AddUsernameState, FormData>(addSavedUsername, { errors: {}, savedCount: 0 })
  const formRef = React.useRef<HTMLFormElement>(null)
  const { errors } = state
  const invalid = (field: AddUsernameField) =>
    errors[field] ? { "aria-invalid": true as const, "aria-describedby": `${field}-error` } : {}

  React.useEffect(() => {
    if (state.savedCount === 0) return
    formRef.current?.reset()
    toast.add({ title: "Username saved" })
  }, [state.savedCount])

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    React.startTransition(() => action(data))
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <FieldGroup className="gap-5">
        <Field data-invalid={!!errors.username || undefined}>
          <FieldLabel htmlFor="username">In-game username</FieldLabel>
          <UsernameInput id="username" name="username" {...invalid("username")} />
          {errors.username && <FieldError id="username-error">{errors.username}</FieldError>}
        </Field>
        <Field data-invalid={!!errors.usernameRepeat || undefined}>
          <FieldLabel htmlFor="usernameRepeat">Type it again</FieldLabel>
          <UsernameInput
            id="usernameRepeat"
            name="usernameRepeat"
            onPaste={(e) => e.preventDefault()}
            onDrop={(e) => e.preventDefault()}
            {...invalid("usernameRepeat")}
          />
          {errors.usernameRepeat ? (
            <FieldError id="usernameRepeat-error">{errors.usernameRepeat}</FieldError>
          ) : (
            <FieldDescription>Exactly as in the game, including capital letters.</FieldDescription>
          )}
        </Field>
        <Field data-invalid={!!errors.label || undefined}>
          <FieldLabel htmlFor="label">
            Label <span className="font-normal text-muted-foreground">(optional)</span>
          </FieldLabel>
          <Input
            id="label"
            name="label"
            maxLength={LABEL_MAX}
            placeholder="Main account"
            className="h-12 rounded-xl bg-background px-4 text-base md:text-base"
            {...invalid("label")}
          />
          {errors.label && <FieldError id="label-error">{errors.label}</FieldError>}
        </Field>
      </FieldGroup>
      <p role="alert" className="text-sm text-destructive empty:hidden">
        {state.formError}
      </p>
      <Button type="submit" size="lg" loading={pending} className="w-full rounded-full">
        Save username
      </Button>
    </form>
  )
}
