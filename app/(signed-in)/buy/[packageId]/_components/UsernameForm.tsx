"use client"

import * as React from "react"

import { UsernameInput } from "@/components/common/UsernameInput"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

import { saveOrderDetails, type DetailsField, type DetailsState } from "../actions"
import { SavedUsernames } from "./SavedUsernames"

type UsernameFormProps = {
  packageId: string
  email: string
  defaultUsername: string
  defaultPhone: string
  savedUsernames: string[]
  phonePlaceholder: string
}

/** Username twice (no pasting into the second box), read-only email, optional phone. */
export function UsernameForm({ packageId, email, defaultUsername, defaultPhone, savedUsernames, phonePlaceholder }: UsernameFormProps) {
  const [state, action, pending] = React.useActionState<DetailsState, FormData>(saveOrderDetails.bind(null, packageId), {
    errors: {},
  })
  const [username, setUsername] = React.useState(defaultUsername)
  const [repeat, setRepeat] = React.useState(defaultUsername)
  const { errors } = state
  const invalid = (field: DetailsField) => (errors[field] ? { "aria-invalid": true as const, "aria-describedby": `${field}-error` } : {})

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    React.startTransition(() => action(data))
  }

  function pickSaved(name: string) {
    setUsername(name)
    setRepeat(name)
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-8">
      <FieldGroup className="gap-6">
        <SavedUsernames names={savedUsernames} selected={username} onPick={pickSaved} />

        <Field data-invalid={!!errors.username || undefined}>
          <FieldLabel htmlFor="username">Your in-game username</FieldLabel>
          <UsernameInput
            id="username"
            name="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            {...invalid("username")}
          />
          {errors.username ? (
            <FieldError id="username-error">{errors.username}</FieldError>
          ) : (
            <FieldDescription>Exactly as it shows in the game, including capital letters.</FieldDescription>
          )}
        </Field>

        <Field data-invalid={!!errors.usernameRepeat || undefined}>
          <FieldLabel htmlFor="usernameRepeat">Type it again</FieldLabel>
          <UsernameInput
            id="usernameRepeat"
            name="usernameRepeat"
            value={repeat}
            onChange={(e) => setRepeat(e.target.value)}
            onPaste={(e) => e.preventDefault()}
            onDrop={(e) => e.preventDefault()}
            {...invalid("usernameRepeat")}
          />
          {errors.usernameRepeat ? (
            <FieldError id="usernameRepeat-error">{errors.usernameRepeat}</FieldError>
          ) : (
            <FieldDescription>Typing it twice catches mistakes, so pasting is off here.</FieldDescription>
          )}
        </Field>
      </FieldGroup>

      <FieldGroup className="gap-6">
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input id="email" type="email" value={email} readOnly className="h-12 rounded-xl bg-muted px-4 text-base md:text-base" />
          <FieldDescription>We&apos;ll send your receipt and delivery updates here.</FieldDescription>
        </Field>

        <Field data-invalid={!!errors.phone || undefined}>
          <FieldLabel htmlFor="phone">
            Phone number <span className="font-normal text-muted-foreground">(optional)</span>
          </FieldLabel>
          <Input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder={phonePlaceholder}
            defaultValue={defaultPhone}
            className="h-12 rounded-xl px-4 text-base md:text-base"
            {...invalid("phone")}
          />
          {errors.phone && <FieldError id="phone-error">{errors.phone}</FieldError>}
        </Field>
      </FieldGroup>

      <p role="alert" className="text-sm text-destructive empty:hidden">
        {state.formError}
      </p>

      <Button type="submit" size="lg" loading={pending} className="w-full rounded-full">
        Continue
      </Button>
    </form>
  )
}
