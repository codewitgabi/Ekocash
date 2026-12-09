import { Button } from "@/components/ui/button"

import { continueAfterSetup } from "../actions"

/** Setup finished but the page was reloaded before Continue. */
export function FinishSetup() {
  return (
    <form action={continueAfterSetup} className="flex flex-col gap-4">
      <p className="-mt-4 text-sm text-pretty text-muted-foreground">
        Your authenticator app is set up. If you didn&apos;t save your backup codes, ask an admin to reset two-step
        verification for you once you&apos;re in.
      </p>
      <Button type="submit" className="w-full">
        Continue
      </Button>
    </form>
  )
}
