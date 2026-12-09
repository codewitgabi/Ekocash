"use client"

import * as React from "react"
import { REGEXP_ONLY_DIGITS } from "input-otp"

import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"

type OtpInputProps = Omit<React.ComponentProps<typeof InputOTP>, "maxLength" | "render" | "children"> & {
  length?: number
}

/**
 * Digit-only code boxes with 44px+ touch targets. Accepts a pasted code and
 * offers the code from an SMS/email on phones (autocomplete=one-time-code).
 */
export function OtpInput({ length = 6, ...props }: OtpInputProps) {
  return (
    <InputOTP
      maxLength={length}
      pattern={REGEXP_ONLY_DIGITS}
      inputMode="numeric"
      autoComplete="one-time-code"
      containerClassName="w-full"
      {...props}
    >
      <InputOTPGroup className="w-full justify-between gap-2">
        {Array.from({ length }, (_, i) => (
          <InputOTPSlot
            key={i}
            index={i}
            aria-invalid={props["aria-invalid"]}
            className="data h-14 flex-1 rounded-xl border bg-background text-xl first:rounded-xl last:rounded-xl sm:h-16 sm:text-2xl"
          />
        ))}
      </InputOTPGroup>
    </InputOTP>
  )
}
