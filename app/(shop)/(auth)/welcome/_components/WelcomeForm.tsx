"use client"

import * as React from "react"
import Link from "next/link"

import { ChoiceGroup } from "@/components/common/ChoiceGroup"
import { UsernameInput } from "@/components/common/UsernameInput"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

import { COUNTRIES, type Country } from "@/lib/money"
import { phonePlaceholder } from "@/lib/phone"

import { completeWelcome, type WelcomeField } from "../actions"

const inputClass = "h-12 rounded-xl px-4 text-base md:text-base"

/**
 * 18+ and terms (required), the country (it sets the currency checkout
 * starts on), then optional phone and game username.
 * Submitted with onSubmit so a failed try keeps every answer in place.
 */
export function WelcomeForm({ next }: { next: string | null }) {
  const [state, action, pending] = React.useActionState(completeWelcome, { errors: {} })
  const { errors } = state
  const [country, setCountry] = React.useState<Country>("NG")
  const err = (field: WelcomeField) => (errors[field] ? { "aria-invalid": true, "aria-describedby": `${field}-error` } : {})

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    React.startTransition(() => action(data))
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-8">
      {next && <input type="hidden" name="next" value={next} />}

      <FieldGroup className="gap-4">
        <Field orientation="horizontal" data-invalid={!!errors.adult || undefined}>
          <Checkbox id="adult" name="adult" className="mt-0.5 size-5" {...err("adult")} />
          <FieldContent>
            <FieldLabel htmlFor="adult" className="text-base">
              I&apos;m 18 or older
            </FieldLabel>
            {errors.adult && <FieldError id="adult-error">{errors.adult}</FieldError>}
          </FieldContent>
        </Field>

        <Field orientation="horizontal" data-invalid={!!errors.terms || undefined}>
          <Checkbox id="terms" name="terms" className="mt-0.5 size-5" {...err("terms")} />
          <FieldContent>
            <FieldLabel htmlFor="terms" className="inline text-base">
              I accept the{" "}
              <Link href="/legal/terms" className="text-link underline underline-offset-4">
                Terms
              </Link>{" "}
              and{" "}
              <Link href="/legal/privacy" className="text-link underline underline-offset-4">
                Privacy Policy
              </Link>
            </FieldLabel>
            {errors.terms && <FieldError id="terms-error">{errors.terms}</FieldError>}
          </FieldContent>
        </Field>
      </FieldGroup>

      <ChoiceGroup
        name="country"
        legend="Where are you?"
        description="Checkout starts in your country's currency."
        choices={COUNTRIES}
        value={country}
        onChange={setCountry}
      />

      <FieldGroup className="gap-6">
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
            placeholder={phonePlaceholder(country)}
            className={inputClass}
            {...err("phone")}
          />
          {errors.phone ? (
            <FieldError id="phone-error">{errors.phone}</FieldError>
          ) : (
            <FieldDescription>For order updates on WhatsApp, when we add them.</FieldDescription>
          )}
        </Field>

        <Field data-invalid={!!errors.username || undefined}>
          <FieldLabel htmlFor="username">
            Your game username <span className="font-normal text-muted-foreground">(optional)</span>
          </FieldLabel>
          <UsernameInput id="username" name="username" {...err("username")} />
          {errors.username ? (
            <FieldError id="username-error">{errors.username}</FieldError>
          ) : (
            <FieldDescription>Type it exactly as it shows in the game. We&apos;ll fill it in when you buy.</FieldDescription>
          )}
        </Field>
      </FieldGroup>

      <Button type="submit" size="lg" loading={pending} className="w-full rounded-full">
        Continue
      </Button>
    </form>
  )
}
