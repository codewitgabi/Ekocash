"use client"

import { PlusIcon } from "lucide-react"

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
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { FLOAT_LABEL_MAX } from "@/lib/admin/float-types"

import { addAccount } from "../actions"
import { useFloatForm } from "./useFloatForm"

export function AddAccountDialog({ variant }: { variant: "default" | "outline" }) {
  const { open, setOpen, state, formAction, pending, fieldProps } = useFloatForm(addAccount, "Account added")

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant={variant} size="sm" />}>
        <PlusIcon data-icon="inline-start" />
        Add account
      </DialogTrigger>
      <DialogContent>
        <form action={formAction} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Add a float account</DialogTitle>
            <DialogDescription>
              An in-game account you send game cash from. Record a top-up afterwards to set what&apos;s in it.
            </DialogDescription>
          </DialogHeader>
          <Field data-invalid={state.field === "label" || undefined}>
            <FieldLabel htmlFor="float-label">Name</FieldLabel>
            <Input
              id="float-label"
              name="label"
              placeholder="Main account"
              maxLength={FLOAT_LABEL_MAX}
              autoComplete="off"
              defaultValue={state.values?.label}
              {...fieldProps("label")}
            />
          </Field>
          <FormMessage id="float-form-error">{state.error}</FormMessage>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" loading={pending}>
              Add account
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
