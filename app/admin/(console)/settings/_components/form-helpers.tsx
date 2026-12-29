"use client"

import { startTransition, useActionState } from "react"

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { toast } from "@/components/ui/toast"

import type { SettingsState } from "../actions"

/** 650000 → "6,500"; 650050 → "6,500.50"; null → "". For ₦ inputs. */
export function nairaValue(kobo: number | null): string {
  if (kobo === null) return ""
  const naira = kobo / 100
  return naira.toLocaleString("en-NG", { minimumFractionDigits: kobo % 100 ? 2 : 0, maximumFractionDigits: 2 })
}

/** 55000 → "550.00"; null → "". For GH₵ inputs: cedi amounts always show pesewas. */
export function cediValue(pesewas: number | null): string {
  if (pesewas === null) return ""
  return (pesewas / 100).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/**
 * A settings form that toasts on save. Submitted by hand rather than with
 * `action`, so React doesn't reset the fields after an error.
 */
export function useSettingsForm(
  action: (prev: SettingsState, formData: FormData) => Promise<SettingsState>,
  success: string,
  onSaved?: () => void
) {
  const [state, dispatch, pending] = useActionState(
    async (prev: SettingsState, formData: FormData) => {
      const result = await action(prev, formData)
      if (!result.error) {
        toast.add({ title: success })
        onSaved?.()
      }
      return result
    },
    { error: null, done: 0 }
  )

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    startTransition(() => dispatch(formData))
  }

  /** aria wiring for an input: invalid and pointing at the error when it's at fault, else at its hint. */
  const inputProps = (name: string, hasHint = false) => ({
    id: `settings-${name}`,
    name,
    "aria-invalid": state.field === name || undefined,
    "aria-describedby": state.field === name ? `settings-${name}-error` : hasHint ? `settings-${name}-hint` : undefined,
  })

  return { state, pending, onSubmit, inputProps }
}

/** Label, input, then either the error (when this field is at fault) or the hint. */
export function SettingsField({
  name,
  label,
  hint,
  state,
  className,
  children,
}: {
  name: string
  label: string
  hint?: React.ReactNode
  state: SettingsState
  className?: string
  children: React.ReactNode
}) {
  const invalid = state.field === name
  return (
    <Field data-invalid={invalid || undefined} className={className}>
      <FieldLabel htmlFor={`settings-${name}`}>{label}</FieldLabel>
      {children}
      {invalid ? (
        <FieldError id={`settings-${name}-error`}>{state.error}</FieldError>
      ) : hint ? (
        <FieldDescription id={`settings-${name}-hint`}>{hint}</FieldDescription>
      ) : null}
    </Field>
  )
}

/** Errors not tied to one field. */
export function formLevelError(state: SettingsState): string | null {
  return state.error && !state.field ? state.error : null
}
