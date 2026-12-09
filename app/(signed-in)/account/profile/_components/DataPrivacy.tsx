"use client"

import { useTransition } from "react"
import { DownloadIcon } from "lucide-react"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button, buttonVariants } from "@/components/ui/button"
import { formatDate } from "@/lib/dates"
import { cn } from "@/lib/utils"

import { requestAccountDeletion } from "../actions"

/** Download a copy of your data, or ask for the account to be deleted. */
export function DataPrivacy({ deletionRequestedAt }: { deletionRequestedAt: number | null }) {
  const [pending, startTransition] = useTransition()

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">Your profile, saved usernames and orders, as a file.</p>
        <a href="/account/data" download className={cn(buttonVariants({ variant: "outline" }), "h-11 shrink-0 rounded-full px-5")}>
          <DownloadIcon aria-hidden="true" />
          Download my data
        </a>
      </div>

      <div className="border-t pt-5">
        {deletionRequestedAt ? (
          <p role="status" className="rounded-2xl bg-muted px-5 py-4 text-sm">
            You asked us to delete your account on {formatDate(deletionRequestedAt)}. Our team will process it and email you
            when it&apos;s done.
          </p>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">Ask us to delete your account and personal data.</p>
            <AlertDialog>
              <AlertDialogTrigger render={<Button variant="outline" className="h-11 shrink-0 rounded-full px-5 text-destructive" />}>
                Delete my account
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Our team will delete your profile and saved usernames and email you when it&apos;s done. Records of paid
                    orders are kept for as long as the law requires. Finish any order in progress first.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep my account</AlertDialogCancel>
                  <Button variant="destructive" loading={pending} onClick={() => startTransition(() => requestAccountDeletion())}>
                    Request deletion
                  </Button>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </div>
    </div>
  )
}
