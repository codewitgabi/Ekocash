"use client"

import { useActionState } from "react"

import { Turnstile } from "@/components/common/Turnstile"
import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"
import { useCountdown } from "@/hooks/useCountdown"

import { resendCode, type ResendState } from "../actions"

/** "Resend code" link, held back by a 60-second countdown, with its own security check. */
export function ResendCode({ resendAt, serverNow }: { resendAt: number; serverNow: number }) {
  const [state, action, pending] = useActionState(
    async (prev: ResendState, formData: FormData) => {
      const result = await resendCode(prev, formData)
      if (result.sent) {
        toast.add({ title: "New code sent", description: "It can take a minute to arrive." })
      }
      return result
    },
    { resendAt, serverNow, error: null, sent: false, attempt: 0 }
  )
  const secondsLeft = useCountdown(state.resendAt, state.serverNow)

  return (
    <form action={action} className="flex min-h-11 flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
      <span>Didn&apos;t get it?</span>
      {secondsLeft > 0 ? (
        <span aria-live="off">
          Resend in <span className="data text-foreground">0:{String(secondsLeft).padStart(2, "0")}</span>
        </span>
      ) : (
        <Button type="submit" variant="link" loading={pending} className="h-11 px-0 text-sm">
          Resend code
        </Button>
      )}
      {state.error && (
        <span role="alert" className="text-destructive">
          {state.error}
        </span>
      )}
      {secondsLeft <= 0 && (
        <div className="basis-full">
          <Turnstile resetKey={state.attempt} />
        </div>
      )}
    </form>
  )
}
