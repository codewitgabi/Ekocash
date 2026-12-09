import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"

import { getSiteSettings } from "@/lib/settings"

import { AuthFormSkeleton } from "../_components/AuthFormSkeleton"
import { AuthHeading } from "../_components/AuthHeading"
import { LoginPanel } from "./_components/LoginPanel"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `Log in · ${brandName}` }
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <>
      <AuthHeading title="Log in or create an account">
        <p>Enter your email and we&apos;ll send you a 6-digit code. New here? The same code creates your account.</p>
      </AuthHeading>

      <Suspense fallback={<AuthFormSkeleton />}>
        <LoginPanel searchParams={searchParams} />
      </Suspense>

      <p className="mt-8 text-sm text-muted-foreground">
        By continuing, you agree to our{" "}
        <Link href="/legal/terms" className="text-link underline underline-offset-4">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/legal/privacy" className="text-link underline underline-offset-4">
          Privacy Policy
        </Link>
        .
      </p>
    </>
  )
}
