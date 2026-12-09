"use client"

import { useActionState, useRef, useState } from "react"

import { FormMessage } from "@/components/common/FormMessage"
import { OtpInput } from "@/components/common/OtpInput"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import { verifyStaffCode, type CodeState } from "../actions"

/** Authenticator code (submits itself at 6 digits), or a backup code instead. */
export function CodeForm({ locked, lockedMessage }: { locked: boolean; lockedMessage: string | null }) {
  const formRef = useRef<HTMLFormElement>(null)
  const [kind, setKind] = useState<"app" | "backup">("app")
  const [code, setCode] = useState("")
  const [state, action, pending] = useActionState(
    async (prev: CodeState, formData: FormData) => {
      const result = await verifyStaffCode(prev, formData)
      setCode("")
      return result
    },
    { error: lockedMessage, attempt: 0, locked }
  )

  function switchTo(next: "app" | "backup") {
    setKind(next)
    setCode("")
  }

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-5">
      <input type="hidden" name="kind" value={kind} />

      <div key={`${kind}-${state.attempt}`} className={cn(state.attempt > 0 && "animate-shake")}>
        {kind === "app" ? (
          <>
            <label htmlFor="code" className="sr-only">
              6-digit code from your authenticator app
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
          </>
        ) : (
          <Field>
            <FieldLabel htmlFor="code">Backup code</FieldLabel>
            <Input
              id="code"
              name="code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="abcde-23456"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              disabled={state.locked}
              autoFocus
              aria-invalid={state.error ? true : undefined}
              aria-describedby="code-error"
              className="data h-10"
            />
          </Field>
        )}
      </div>

      <FormMessage id="code-error">{state.error}</FormMessage>

      {!state.locked && (
        <Button type="submit" loading={pending} className="w-full">
          Sign in
        </Button>
      )}

      <Button
        type="button"
        variant="link"
        onClick={() => switchTo(kind === "app" ? "backup" : "app")}
        className="h-auto self-start px-0 text-sm"
      >
        {kind === "app" ? "Use a backup code instead" : "Use your authenticator app instead"}
      </Button>
    </form>
  )
}
