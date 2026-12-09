import Link from "next/link"
import { TriangleAlertIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** The one thing that can't be undone: a wrong username. */
export function UsernameSafety() {
  return (
    <section aria-labelledby="username-title" className="px-5 sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 rounded-3xl bg-warning-soft p-7 sm:flex-row sm:items-center sm:p-10">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-warning text-warning-soft">
          <TriangleAlertIcon aria-hidden="true" className="size-6" />
        </span>
        <div className="flex-1">
          <h2 id="username-title" className="font-heading text-3xl leading-tight tracking-tight">
            Double-check your username.
          </h2>
          <p className="mt-2 max-w-2xl text-pretty text-foreground/80">
            In-game transfers can&apos;t be undone. If the username is wrong, the Game Naira goes
            to someone else and we can&apos;t get it back.
          </p>
        </div>
        <Link
          href="/faq#wrong-username"
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "shrink-0 rounded-full border-warning/30 bg-transparent dark:bg-transparent"
          )}
        >
          How to check it
        </Link>
      </div>
    </section>
  )
}
