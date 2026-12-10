"use client"

import { useState, useTransition } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { toast } from "@/components/ui/toast"

import { renewInviteAction, type InviteState } from "../actions"
import { InviteLink } from "./InviteLink"

/** A fresh link for an invite; the old one stops working. Shows the new link once. */
export function RenewInviteButton({ inviteId }: { inviteId: string }) {
  const [result, setResult] = useState<InviteState | null>(null)
  const [pending, startTransition] = useTransition()

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        loading={pending}
        onClick={() =>
          startTransition(async () => {
            const next = await renewInviteAction(inviteId)
            if (next.error) toast.add({ title: next.error })
            else setResult(next)
          })
        }
      >
        New link
      </Button>
      <Dialog open={Boolean(result?.link)} onOpenChange={(open) => !open && setResult(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New invite link</DialogTitle>
            <DialogDescription>The previous link no longer works.</DialogDescription>
          </DialogHeader>
          {result?.link && result.sentTo && <InviteLink url={result.link} email={result.sentTo} emailSent={result.emailSent} />}
          <DialogFooter>
            <DialogClose render={<Button type="button" />}>Done</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
