"use client"

import { useEffect, useState, useTransition } from "react"
import { BellIcon, BellOffIcon, SmartphoneIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { toast } from "@/components/ui/toast"
import { setSoundOn, soundOn } from "@/lib/admin/alert-sound"
import { disablePush, enablePush, pushIsOn, pushSupport } from "@/lib/admin/push-client"
import type { StaffRole } from "@/lib/admin/roles"

import { sendTestAlert } from "../actions"

type DeviceState = "checking" | "on" | "off" | "denied" | "unavailable" | "failed" | "unsupported" | "needs-install"

async function deviceState(): Promise<DeviceState> {
  const support = pushSupport()
  if (support !== "supported") return support
  if (Notification.permission === "denied") return "denied"
  return (await pushIsOn()) ? "on" : "off"
}

const STATE_TEXT: Record<Exclude<DeviceState, "checking">, string> = {
  on: "This device gets an alert even when the console is closed.",
  off: "Turn this on to get alerts on this device when the console is closed.",
  denied: "Notifications are blocked for this site. Allow them in your browser's site settings, then come back here.",
  unavailable: "Notifications aren't available yet. Alerts still pop up while the console is open.",
  failed: "This browser couldn't turn notifications on. Try again in a moment, or use Chrome, Edge, Firefox or Safari.",
  unsupported: "This browser can't show notifications. Alerts still pop up while the console is open.",
  "needs-install":
    "On iPhone and iPad, add the console to your Home Screen first: tap Share, then Add to Home Screen, and open it from there.",
}

/** Turning alerts on or off for this device, a test, and the in-console sound. */
export function NotificationSettings({
  role,
  open,
  onOpenChange,
}: {
  role: StaffRole
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>{open && <SettingsBody role={role} />}</DialogContent>
    </Dialog>
  )
}

/** Mounted each time the dialog opens, so it reads this device's current state. */
function SettingsBody({ role }: { role: StaffRole }) {
  const [state, setState] = useState<DeviceState>("checking")
  const [sound, setSound] = useState(soundOn)
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    let current = true
    void deviceState().then((next) => {
      if (current) setState(next)
    })
    return () => {
      current = false
    }
  }, [])

  const turnOn = () =>
    startTransition(async () => {
      const result = await enablePush()
      setState(result === "dismissed" ? "off" : result)
      if (result === "on") toast.add({ title: "Notifications on for this device" })
    })

  const turnOff = () =>
    startTransition(async () => {
      await disablePush()
      setState("off")
      toast.add({ title: "Notifications off for this device" })
    })

  const test = () =>
    startTransition(async () => {
      const result = await sendTestAlert()
      toast.add({ title: result.message, type: result.ok ? "success" : "error" })
    })

  const what = role === "admin" ? "an order is ready to deliver or is held for review" : "an order is ready to deliver"

  return (
    <>
      <DialogHeader>
        <DialogTitle>Notifications</DialogTitle>
        <DialogDescription>You&apos;ll get an alert when {what}.</DialogDescription>
      </DialogHeader>

      <section aria-labelledby="alerts-device" className="flex flex-col gap-3 rounded-lg border p-4">
        <div className="flex items-start gap-3">
          {state === "on" ? (
            <BellIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
          ) : state === "needs-install" ? (
            <SmartphoneIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          ) : (
            <BellOffIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          )}
          <div className="flex min-w-0 flex-col gap-1">
            <h3 id="alerts-device" className="text-sm font-medium">
              On this device
            </h3>
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {state === "checking" ? "Checking…" : STATE_TEXT[state]}
            </p>
          </div>
        </div>
        {(state === "off" || state === "failed") && (
          <Button size="sm" className="w-fit" onClick={turnOn} loading={pending}>
            {state === "failed" ? "Try again" : "Turn on"}
          </Button>
        )}
        {state === "on" && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={test} disabled={pending}>
              Send a test
            </Button>
            <Button size="sm" variant="ghost" onClick={turnOff} disabled={pending}>
              Turn off
            </Button>
          </div>
        )}
      </section>

      <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
        <Label htmlFor="alert-sound" className="flex flex-col items-start gap-1 font-normal">
          <span className="font-medium">Sound in the console</span>
          <span className="text-muted-foreground">A short chime with each pop-up while the console is open.</span>
        </Label>
        <Switch
          id="alert-sound"
          checked={sound}
          onCheckedChange={(checked) => {
            setSound(checked)
            setSoundOn(checked)
          }}
        />
      </div>

      <p className="text-xs text-muted-foreground">Signing out turns notifications off on this device.</p>

      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>Done</DialogClose>
      </DialogFooter>
    </>
  )
}
