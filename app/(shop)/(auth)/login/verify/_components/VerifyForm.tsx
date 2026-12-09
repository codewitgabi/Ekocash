"use client"

import { useActionState, useRef, useState } from "react"

import { OtpInput } from "@/components/common/OtpInput"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { FormMessage } from "../../../_components/FormMessage"
import { verifyCode, type VerifyState } from "../actions"

/** The 6 code boxes. Submits by itself once all 6 digits are in. */
export function VerifyForm({ locked, lockedMessage }: { locked: boolean; lockedMessage: string | null }) {
  const formRef = useRef<HTMLFormElement>(null)
  const [code, setCode] = useState("")
  const [state, action, pending] = useActionState(
    async (prev: VerifyState, formData: FormData) => {
      const result = await verifyCode(prev, formData)
      setCode("")
      return result
    },
    { error: lockedMessage, attempt: 0, locked }
  )

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-5">
      <div key={state.attempt} className={cn(state.attempt > 0 && "animate-shake")}>
        <label htmlFor="code" className="sr-only">
          6-digit code
        </label>
        <OtpInput
          id="code"
          name="code"
          value={code}
          onChange={setCode}
          onComplete={() => formRef.current?.requestSubmit()}
          disabled={pending || state.locked}
          autoFocus
          aria-invalid={state.error ? true : undefined}
          aria-describedby="code-error"
        />
      </div>

      <FormMessage id="code-error">{state.error}</FormMessage>

      {!state.locked && (
        <Button type="submit" size="lg" loading={pending} className="w-full rounded-full">
          Log in
        </Button>
      )}
    </form>
  )
}
