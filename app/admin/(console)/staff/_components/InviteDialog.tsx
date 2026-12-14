"use client"

import { startTransition, useActionState, useState } from "react"
import { UserPlusIcon } from "lucide-react"

import { FormMessage } from "@/components/common/FormMessage"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"

import { inviteAction, type InviteState } from "../actions"
import { InviteLink } from "./InviteLink"

const ROLE_HINTS = {
  admin: "Admin: everything, including staff, settings, refunds and float.",
  operator: "Operator: the delivery queue and the orders they handle.",
  reporting: "Reporting: reports only.",
} as const

export function InviteDialog() {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" />}>
        <UserPlusIcon data-icon="inline-start" />
        Invite
      </DialogTrigger>
      <DialogContent>
        {/* Mounted only while open, so each invite starts empty. */}
        <InviteForm />
      </DialogContent>
    </Dialog>
  )
}

function InviteForm() {
  const [role, setRole] = useState<keyof typeof ROLE_HINTS>("operator")
  const [state, dispatch, pending] = useActionState(inviteAction, { error: null, link: null, sentTo: null, emailSent: false })
  const errorFor = (name: InviteState["field"]) => (state.field === name ? state.error : null)

  if (state.link && state.sentTo) {
    return (
      <div className="flex flex-col gap-5">
        <DialogHeader>
          <DialogTitle>Invite ready</DialogTitle>
          <DialogDescription>They set their own password, then set up two-step verification at their first sign-in.</DialogDescription>
        </DialogHeader>
        <InviteLink url={state.link} email={state.sentTo} emailSent={state.emailSent} />
        <DialogFooter>
          <DialogClose render={<Button type="button" />}>Done</DialogClose>
        </DialogFooter>
      </div>
    )
  }

  return (
    // Submitted by hand so React doesn't reset the fields after an error.
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const formData = new FormData(event.currentTarget)
        startTransition(() => dispatch(formData))
      }}
      className="flex flex-col gap-5"
    >
      <DialogHeader>
        <DialogTitle>Invite someone</DialogTitle>
        <DialogDescription>You&apos;ll get a link to send them. Nobody can sign in until they accept it.</DialogDescription>
      </DialogHeader>

      <Field data-invalid={state.field === "name" || undefined}>
        <FieldLabel htmlFor="invite-name">Name</FieldLabel>
        <Input
          id="invite-name"
          name="name"
          maxLength={60}
          autoComplete="off"
          aria-invalid={state.field === "name" || undefined}
          aria-describedby={state.field === "name" ? "invite-name-error" : undefined}
        />
        {errorFor("name") && <FieldError id="invite-name-error">{errorFor("name")}</FieldError>}
      </Field>

      <Field data-invalid={state.field === "email" || undefined}>
        <FieldLabel htmlFor="invite-email">Work email</FieldLabel>
        <Input
          id="invite-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={state.field === "email" || undefined}
          aria-describedby={state.field === "email" ? "invite-email-error" : undefined}
        />
        {errorFor("email") && <FieldError id="invite-email-error">{errorFor("email")}</FieldError>}
      </Field>

      <Field data-invalid={state.field === "role" || undefined}>
        <FieldLabel htmlFor="invite-role">Role</FieldLabel>
        <NativeSelect
          id="invite-role"
          name="role"
          value={role}
          onChange={(e) => setRole(e.target.value as typeof role)}
          aria-describedby="invite-role-hint"
        >
          <NativeSelectOption value="operator">Operator</NativeSelectOption>
          <NativeSelectOption value="reporting">Reporting</NativeSelectOption>
          <NativeSelectOption value="admin">Admin</NativeSelectOption>
        </NativeSelect>
        <FieldDescription id="invite-role-hint">{ROLE_HINTS[role]}</FieldDescription>
      </Field>

      <FormMessage>{state.field ? null : state.error}</FormMessage>
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" loading={pending}>
          Create invite
        </Button>
      </DialogFooter>
    </form>
  )
}
