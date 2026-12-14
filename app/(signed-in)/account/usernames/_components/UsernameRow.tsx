"use client"

import { useTransition } from "react"
import { Trash2Icon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"
import type { SavedUsername } from "@/lib/auth/profiles"

import { deleteSavedUsername, makeDefaultUsername } from "../actions"

/** One saved username: label, a default badge, and its actions. */
export function UsernameRow({ entry, isDefault }: { entry: SavedUsername; isDefault: boolean }) {
  const [pending, startTransition] = useTransition()

  function run(action: () => Promise<string | null>, title: string) {
    startTransition(async () => {
      const error = await action()
      toast.add({ title: error ?? title })
    })
  }

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border px-5 py-3" aria-busy={pending}>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="data [overflow-wrap:anywhere]">@{entry.username}</span>
        <span className="text-sm text-muted-foreground">{entry.label ?? "No label"}</span>
      </span>
      {isDefault ? (
        <Badge variant="secondary" className="h-7 rounded-full px-3">
          Default
        </Badge>
      ) : (
        <Button
          variant="ghost"
          disabled={pending}
          onClick={() => run(() => makeDefaultUsername(entry.id), `@${entry.username} is now your default`)}
          className="h-11 rounded-full"
        >
          Make default
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon"
        disabled={pending}
        aria-label={`Delete @${entry.username}`}
        onClick={() => run(() => deleteSavedUsername(entry.id), `@${entry.username} deleted`)}
        className="size-11 rounded-full text-muted-foreground hover:text-destructive"
      >
        <Trash2Icon />
      </Button>
    </li>
  )
}
