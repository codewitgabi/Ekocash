"use client"

import { useState, useTransition } from "react"

import { FormMessage } from "@/components/common/FormMessage"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { toast } from "@/components/ui/toast"
import { actingOn } from "@/lib/admin/console-events"
import type { DeliveryRow } from "@/lib/admin/delivery-types"
import { formatUnits } from "@/lib/money"

import { resolveUnconfirmed, type ResolveChoice } from "../actions"
import { ResolveFields, type ResolveDraft } from "./ResolveFields"

const EMPTY: ResolveDraft = { result: "sent", txRef: "", note: "" }

type Props = {
  delivery: Pick<DeliveryRow, "ref" | "username" | "units">
  /** Called after the decision is saved. */
  onResolved?: () => void
}

/** Decide on a send the game didn't confirm: pick an answer, then confirm it. */
export function ResolveDialog({ delivery, onResolved }: Props) {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<"choose" | "confirm">("choose")
  const [draft, setDraft] = useState(EMPTY)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const sent = draft.result === "sent"

  function reset(next: boolean) {
    setOpen(next)
    if (next) {
      setStep("choose")
      setDraft(EMPTY)
      setError(null)
    }
  }

  function submit() {
    const choice: ResolveChoice = sent ? { result: "sent", txRef: draft.txRef } : { result: "not_sent", note: draft.note }
    startTransition(async () => {
      try {
        const result = await actingOn(delivery.ref, resolveUnconfirmed)(delivery.ref, choice)
        if (result.error) {
          setError(result.error)
          return
        }
        setOpen(false)
        toast.add({ title: sent ? "Marked delivered" : "The system will send it again, or put it on hold" })
        onResolved?.()
      } catch {
        setError("That didn't go through. Check your connection and try again.")
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogTrigger render={<Button size="sm" />}>Resolve</DialogTrigger>
      <DialogContent>
        <form
          className="flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault()
            if (step === "choose") {
              setError(null)
              setStep("confirm")
            } else submit()
          }}
        >
          <DialogHeader>
            <DialogTitle>{step === "choose" ? "Resolve this delivery" : "Are you sure?"}</DialogTitle>
            <DialogDescription>
              <span className="data">{formatUnits(delivery.units)}</span> to <span className="data">@{delivery.username}</span> ·{" "}
              <span className="data">{delivery.ref}</span>
            </DialogDescription>
          </DialogHeader>

          {step === "choose" ? (
            <ResolveFields draft={draft} onChange={setDraft} />
          ) : (
            <p className="text-sm text-pretty">
              {sent ? (
                <>
                  The order is marked delivered with transaction reference <span className="data">{draft.txRef.trim()}</span>.
                </>
              ) : (
                "The system sends it again. If its retries are used up, it goes on hold for you to retry or refund."
              )}{" "}
              Your decision is written to the audit log.
            </p>
          )}

          <FormMessage>{error}</FormMessage>

          <DialogFooter>
            {step === "choose" ? (
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
            ) : (
              <Button type="button" variant="outline" disabled={pending} onClick={() => setStep("choose")}>
                Back
              </Button>
            )}
            <Button type="submit" loading={pending} disabled={step === "choose" && sent && !draft.txRef.trim()}>
              {step === "choose" ? "Continue" : sent ? "Mark delivered" : "Send back to the system"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
