"use client"

import { useActionState, useRef, useState } from "react"

import { CopyField } from "@/components/common/CopyField"
import { FormMessage } from "@/components/common/FormMessage"
import { OtpInput } from "@/components/common/OtpInput"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { confirmSetup, type SetupState } from "../actions"
import { BackupCodes } from "./BackupCodes"

/**
 * First sign-in: scan the QR code, enter the first code, then save the
 * backup codes. `qrSvg` is rendered on the server by the qrcode library, so
 * its markup is safe to inject as HTML.
 */
export function SetupFlow({
  qrSvg,
  secret,
  locked,
  lockedMessage,
}: {
  qrSvg: string
  secret: string
  locked: boolean
  lockedMessage: string | null
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const [code, setCode] = useState("")
  const [state, action, pending] = useActionState(
    async (prev: SetupState, formData: FormData) => {
      const result = await confirmSetup(prev, formData)
      setCode("")
      return result
    },
    { error: lockedMessage, attempt: 0, locked, backupCodes: null }
  )

  if (state.backupCodes) return <BackupCodes codes={state.backupCodes} />

  return (
    <ol className="flex flex-col gap-6">
      <SetupStep number={1} title="Get an authenticator app">
        <p>Google Authenticator, Microsoft Authenticator and 1Password all work.</p>
      </SetupStep>

      <SetupStep number={2} title="Scan this QR code with the app">
        <div
          role="img"
          aria-label="QR code for your authenticator app"
          className="mt-3 size-44 overflow-hidden rounded-lg border bg-white p-1.5 [&_svg]:size-full"
          dangerouslySetInnerHTML={{ __html: qrSvg }}
        />
        <details className="mt-3">
          <summary className="cursor-pointer text-sm text-link underline-offset-4 hover:underline">
            Can&apos;t scan it? Enter a key instead
          </summary>
          <CopyField label="Setup key" value={secret} copyValue={secret.replace(/\s/g, "")} className="mt-3" valueClassName="text-sm" />
        </details>
      </SetupStep>

      <SetupStep number={3} title="Enter the 6-digit code the app shows">
        <form ref={formRef} action={action} className="mt-3 flex flex-col gap-4">
          <div key={state.attempt} className={cn(state.attempt > 0 && "animate-shake")}>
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
              aria-invalid={state.error ? true : undefined}
              aria-describedby="code-error"
            />
          </div>
          <FormMessage id="code-error">{state.error}</FormMessage>
          {!state.locked && (
            <Button type="submit" loading={pending} className="w-full">
              Turn on two-step verification
            </Button>
          )}
        </form>
      </SetupStep>
    </ol>
  )
}

function SetupStep({ number, title, children }: { number: number; title: string; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[1.75rem_1fr] gap-x-3">
      <span className="flex size-7 items-center justify-center rounded-full bg-muted text-sm font-semibold" aria-hidden="true">
        {number}
      </span>
      <div className="min-w-0 text-sm text-muted-foreground">
        <h2 className="text-base leading-7 font-medium text-foreground">
          <span className="sr-only">Step {number}: </span>
          {title}
        </h2>
        {children}
      </div>
    </li>
  )
}
