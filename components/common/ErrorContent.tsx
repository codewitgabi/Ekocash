"use client"

import { useEffect } from "react"
import Link from "next/link"
import * as Sentry from "@sentry/nextjs"
import { CloudAlertIcon } from "lucide-react"

import { StatusPage } from "@/components/common/StatusPage"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * "Something went wrong" with Try again and a support link. Never shows the
 * error itself; only the digest, a short reference support can look up in the
 * server logs.
 */
export function ErrorContent({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null

  useEffect(() => {
    // React error boundaries swallow render errors, so report them here.
    Sentry.captureException(error)
  }, [error])

  return (
    <StatusPage
      icon={CloudAlertIcon}
      title="Something went wrong"
      actions={
        <>
          <Button size="lg" onClick={() => retry()} className="rounded-full px-8">
            Try again
          </Button>
          <Link href="/support" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "rounded-full px-8")}>
            Contact support
          </Link>
        </>
      }
    >
      <p>This page didn&apos;t load properly. Trying again usually fixes it. If you were paying, your payment is not lost.</p>
      {digest && (
        <p className="text-sm">
          Error ref <span className="data text-foreground">{digest}</span>
        </p>
      )}
    </StatusPage>
  )
}
