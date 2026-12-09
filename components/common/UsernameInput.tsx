"use client"

import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { USERNAME_MAX } from "@/lib/username"
import { cn } from "@/lib/utils"

/**
 * In-game username field with a fixed "@" in front. The "@" is only shown,
 * never sent; one typed or pasted at the start is dropped. Data style, and
 * no autocorrect, capitalisation or spellcheck, so what's typed is exactly
 * what's sent.
 */
export function UsernameInput({ className, onChange, ...props }: React.ComponentProps<typeof InputGroupInput>) {
  return (
    <InputGroup className={cn("h-12 rounded-xl", className)}>
      <InputGroupAddon className="pl-4">
        <InputGroupText aria-hidden="true" className="data text-base text-muted-foreground">
          @
        </InputGroupText>
      </InputGroupAddon>
      <InputGroupInput
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        maxLength={USERNAME_MAX}
        className="data h-full pr-4 pl-0.5 text-base md:text-base"
        onChange={(event) => {
          const value = event.target.value
          if (value.startsWith("@")) event.target.value = value.replace(/^@+/, "")
          onChange?.(event)
        }}
        {...props}
      />
    </InputGroup>
  )
}
