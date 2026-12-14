"use client"

import { useActionState, useState } from "react"

import { toast } from "@/components/ui/toast"

import type { FloatFormState } from "../actions"

/** Dialog open state plus an action that closes it and toasts on success. */
export function useFloatForm(action: (prev: FloatFormState, formData: FormData) => Promise<FloatFormState>, success: string) {
  const [open, setOpen] = useState(false)
  const [state, formAction, pending] = useActionState(
    async (prev: FloatFormState, formData: FormData) => {
      const result = await action(prev, formData)
      if (!result.error) {
        setOpen(false)
        toast.add({ title: success })
      }
      return result
    },
    { error: null, done: 0 }
  )

  /** Props for a field: marks it invalid and points at the error when it's the one at fault. */
  const fieldProps = (name: string, hintId?: string) => ({
    "aria-invalid": state.field === name || undefined,
    "aria-describedby": state.field === name ? "float-form-error" : hintId,
  })

  return { open, setOpen, state, formAction, pending, fieldProps }
}
