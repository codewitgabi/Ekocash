"use client"

import { startTransition, useActionState, useState } from "react"

import { ConfirmActionDialog, type ConfirmActionState } from "@/components/admin/ConfirmActionDialog"
import { FormMessage } from "@/components/common/FormMessage"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { toast } from "@/components/ui/toast"
import { ROLE_LABELS, type StaffRole } from "@/lib/admin/roles"

import { changeRoleAction, resetTwoFactorAction, setActiveAction } from "../actions"
import { ROLE_HINTS } from "./role-hints"

type Person = { id: string; name: string; email: string; role: StaffRole; active: boolean; twoFactor: boolean }

/** Role, two-step reset and access for one person. The signed-in admin's own account is read-only here. */
export function ManageStaffDialog({ person, isSelf }: { person: Person; isSelf: boolean }) {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="ghost" size="sm" />}>
        Manage<span className="sr-only"> {person.name}</span>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{person.name}</DialogTitle>
          <DialogDescription>{person.email}</DialogDescription>
        </DialogHeader>
        {isSelf ? (
          <p className="text-sm text-muted-foreground">
            This is you. Another admin has to change your role, access or two-step verification, so nobody locks themselves out.
          </p>
        ) : (
          <div className="flex flex-col divide-y">
            <RoleForm person={person} />
            <Row
              title="Two-step verification"
              text={
                person.twoFactor
                  ? "Set up. Reset it if they lost their phone and their backup codes."
                  : "They'll set it up at their next sign-in."
              }
            >
              {person.twoFactor && (
                <ConfirmActionDialog
                  trigger="Reset"
                  triggerVariant="outline"
                  title={`Reset ${person.name}'s two-step verification?`}
                  description="Their authenticator and backup codes stop working and they're signed out. They set it up again at their next sign-in, so make sure it's really them asking."
                  confirm="Reset"
                  success="Two-step verification reset"
                  destructive
                  action={resetTwoFactorAction.bind(null, person.id)}
                />
              )}
            </Row>
            <Row title="Access" text={person.active ? "They can sign in." : "Turned off. They can't sign in."}>
              {person.active ? (
                <ConfirmActionDialog
                  trigger="Turn off"
                  triggerVariant="outline"
                  title={`Turn off ${person.name}'s access?`}
                  description="They're signed out now and can't sign in until an admin turns access back on. Their past actions stay in the audit log."
                  confirm="Turn off access"
                  success="Access turned off"
                  destructive
                  action={setActiveAction.bind(null, person.id, false)}
                />
              ) : (
                <ConfirmActionDialog
                  trigger="Turn on"
                  triggerVariant="outline"
                  title={`Turn ${person.name}'s access back on?`}
                  description="They can sign in again with their password and two-step verification."
                  confirm="Turn on access"
                  success="Access turned on"
                  action={setActiveAction.bind(null, person.id, true)}
                />
              )}
            </Row>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function Row({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-4">
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">{text}</p>
      </div>
      {children}
    </div>
  )
}

function RoleForm({ person }: { person: Person }) {
  const [role, setRole] = useState(person.role)
  const [state, dispatch, pending] = useActionState(
    async (prev: ConfirmActionState, formData: FormData) => {
      const result = await changeRoleAction(person.id, prev, formData)
      if (!result.error) toast.add({ title: `${person.name} is now ${ROLE_LABELS[formData.get("role") as StaffRole]}` })
      return result
    },
    { error: null, done: 0 }
  )

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const formData = new FormData(event.currentTarget)
        startTransition(() => dispatch(formData))
      }}
      className="flex flex-col gap-2 pb-4"
    >
      <Label htmlFor={`role-${person.id}`}>Role</Label>
      <div className="flex gap-2">
        <NativeSelect
          id={`role-${person.id}`}
          name="role"
          value={role}
          onChange={(e) => setRole(e.target.value as StaffRole)}
          className="flex-1"
        >
          {(Object.keys(ROLE_LABELS) as StaffRole[]).map((r) => (
            <NativeSelectOption key={r} value={r}>
              {ROLE_LABELS[r]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button type="submit" variant="outline" loading={pending} disabled={role === person.role}>
          Save role
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        {ROLE_HINTS[role] ?? "Pick a role for them."} Saving signs them out, so their console reloads with the right pages.
      </p>
      <FormMessage>{state.error}</FormMessage>
    </form>
  )
}
