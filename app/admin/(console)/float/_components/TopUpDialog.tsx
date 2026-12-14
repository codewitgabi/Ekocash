"use client"

import { useState } from "react"
import { ArrowDownToLineIcon } from "lucide-react"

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
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { FLOAT_REF_MAX, TOPUP_SOURCES } from "@/lib/admin/float-types"

import { topUp } from "../actions"
import { useFloatForm } from "./useFloatForm"

/** Record game cash that arrived in one of the accounts. */
export function TopUpDialog({ accounts }: { accounts: { id: string; label: string }[] }) {
  const { open, setOpen, state, formAction, pending, fieldProps } = useFloatForm(topUp, "Top-up recorded")
  const invalid = (name: string) => state.field === name || undefined
  // Controlled: React's form reset after an error would put selects back to their first option.
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "")
  const [source, setSource] = useState("")

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setSource("")
      }}
    >
      <DialogTrigger render={<Button size="sm" />}>
        <ArrowDownToLineIcon data-icon="inline-start" />
        Record top-up
      </DialogTrigger>
      <DialogContent>
        <form action={formAction} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Record a top-up</DialogTitle>
            <DialogDescription>Record game cash once it&apos;s in the game account, not before.</DialogDescription>
          </DialogHeader>

          {accounts.length > 1 ? (
            <Field data-invalid={invalid("account")}>
              <FieldLabel htmlFor="topup-account">Account</FieldLabel>
              <NativeSelect
                id="topup-account"
                name="account"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                {...fieldProps("account")}
              >
                {accounts.map((a) => (
                  <NativeSelectOption key={a.id} value={a.id}>
                    {a.label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
          ) : (
            <input type="hidden" name="account" value={accounts[0]?.id ?? ""} />
          )}

          <Field data-invalid={invalid("units")}>
            <FieldLabel htmlFor="topup-units">Game Naira received</FieldLabel>
            <Input
              id="topup-units"
              name="units"
              inputMode="numeric"
              autoComplete="off"
              placeholder="500,000"
              className="data"
              defaultValue={state.values?.units}
              {...fieldProps("units")}
            />
          </Field>

          <Field data-invalid={invalid("source")}>
            <FieldLabel htmlFor="topup-source">Where it came from</FieldLabel>
            <NativeSelect
              id="topup-source"
              name="source"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              {...fieldProps("source")}
            >
              <NativeSelectOption value="" disabled>
                Choose one
              </NativeSelectOption>
              {TOPUP_SOURCES.map((s) => (
                <NativeSelectOption key={s.value} value={s.value}>
                  {s.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>

          <Field data-invalid={invalid("cost")}>
            <FieldLabel htmlFor="topup-cost">What it cost (₦, optional)</FieldLabel>
            <Input
              id="topup-cost"
              name="cost"
              inputMode="decimal"
              autoComplete="off"
              placeholder="450,000"
              className="data"
              defaultValue={state.values?.cost}
              {...fieldProps("cost", "topup-cost-hint")}
            />
            <FieldDescription id="topup-cost-hint">Needed to show margin in reports.</FieldDescription>
          </Field>

          <Field data-invalid={invalid("reference")}>
            <FieldLabel htmlFor="topup-reference">Reference</FieldLabel>
            <Input
              id="topup-reference"
              name="reference"
              maxLength={FLOAT_REF_MAX}
              autoComplete="off"
              defaultValue={state.values?.reference}
              {...fieldProps("reference", "topup-reference-hint")}
            />
            <FieldDescription id="topup-reference-hint">The seller&apos;s receipt, the transfer ID, or who sent it.</FieldDescription>
          </Field>

          <FormMessage id="float-form-error">{state.error}</FormMessage>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" loading={pending}>
              Record top-up
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
