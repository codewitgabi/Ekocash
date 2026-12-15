import { UserLockIcon } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import type { GameSession } from "@/lib/admin/delivery-types"

/** Shown while the game wants a person to sign in, which can't be done from the console. */
export function GameSignInBanner({ session }: { session: GameSession | null }) {
  if (!session?.needsHuman) return null
  return (
    <Alert className="border-warning/60 bg-warning-soft px-4 py-3 text-warning">
      <UserLockIcon />
      <AlertTitle className="text-base">The game wants a person to sign in</AlertTitle>
      <AlertDescription className="text-foreground">
        It asked for a CAPTCHA on <span className="data">{session.account}</span>, so nothing is being sent. Ask your developer to run the
        sign-in command, then resume delivery.
      </AlertDescription>
    </Alert>
  )
}
