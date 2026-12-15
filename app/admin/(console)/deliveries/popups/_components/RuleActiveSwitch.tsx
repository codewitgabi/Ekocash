"use client"

import { useOptimistic, useTransition } from "react"

import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { toast } from "@/components/ui/toast"

import { setRuleActive } from "../actions"

/** Turns a rule on or off at once. A rule that's off is kept but not used. */
export function RuleActiveSwitch({ id, name, active }: { id: string; name: string; active: boolean }) {
  const [shown, setShown] = useOptimistic(active)
  const [pending, startTransition] = useTransition()

  function change(next: boolean) {
    startTransition(async () => {
      setShown(next)
      const error = await setRuleActive(id, next).catch(() => "That didn't save. Check your connection and try again.")
      toast.add({ title: error ?? (next ? "Rule turned on" : "Rule turned off") })
    })
  }

  return (
    <Label className="font-normal text-muted-foreground">
      {shown ? "On" : "Off"}
      <Switch checked={shown} disabled={pending} onCheckedChange={change} aria-label={`Use the rule ${name}`} />
    </Label>
  )
}
