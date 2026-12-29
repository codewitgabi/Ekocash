"use client"

import * as React from "react"

import { ChoiceGroup } from "@/components/common/ChoiceGroup"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { toast } from "@/components/ui/toast"

import { COUNTRIES, type Country } from "@/lib/money"
import { phonePlaceholder } from "@/lib/phone"

import { updateContact, type ContactState } from "../actions"

type Props = { email: string; phone: string; country: Country; marketing: boolean }

/** Read-only email, country, optional phone and the marketing email switch. */
export function ContactForm({ email, phone, country: savedCountry, marketing }: Props) {
  const [state, action, pending] = React.useActionState<ContactState, FormData>(updateContact, { savedCount: 0 })
  const [country, setCountry] = React.useState<Country>(savedCountry)

  React.useEffect(() => {
    if (state.savedCount > 0) toast.add({ title: "Contact details saved" })
  }, [state.savedCount])

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    React.startTransition(() => action(data))
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <FieldGroup className="gap-5">
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input id="email" type="email" value={email} readOnly className="h-12 rounded-xl bg-muted px-4 text-base md:text-base" />
          <FieldDescription>You sign in with this email. Contact support to change it.</FieldDescription>
        </Field>
        <div className="flex flex-col gap-2">
          <ChoiceGroup
            name="country"
            legend="Country"
            description="Checkout starts in your country's currency. While both currencies are available, you can pick the other one there."
            choices={COUNTRIES}
            value={country}
            onChange={setCountry}
          />
          {state.countryError && (
            <p role="alert" className="text-sm text-destructive">
              {state.countryError}
            </p>
          )}
        </div>
        <Field data-invalid={!!state.phoneError || undefined}>
          <FieldLabel htmlFor="phone">
            Phone number <span className="font-normal text-muted-foreground">(optional)</span>
          </FieldLabel>
          <Input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder={phonePlaceholder(country)}
            defaultValue={phone}
            aria-invalid={!!state.phoneError || undefined}
            aria-describedby={state.phoneError ? "phone-error" : undefined}
            className="h-12 rounded-xl px-4 text-base md:text-base"
          />
          {state.phoneError && <FieldError id="phone-error">{state.phoneError}</FieldError>}
        </Field>
        <Field orientation="horizontal" className="min-h-11 items-center justify-between gap-4">
          <FieldLabel htmlFor="marketing" className="flex flex-col items-start gap-0.5 font-normal">
            <span className="font-medium">Offers and news by email</span>
            <span className="text-sm text-muted-foreground">Occasional. Order emails are always sent.</span>
          </FieldLabel>
          <Switch id="marketing" name="marketing" defaultChecked={marketing} />
        </Field>
      </FieldGroup>
      <Button type="submit" size="lg" loading={pending} className="w-full rounded-full sm:w-auto sm:self-start sm:px-8">
        Save changes
      </Button>
    </form>
  )
}
