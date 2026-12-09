import { Suspense } from "react"
import type { Metadata } from "next"

import { getSiteSettings } from "@/lib/settings"

import { AuthFormSkeleton } from "../../_components/AuthFormSkeleton"
import { AuthHeading } from "../../_components/AuthHeading"
import { VerifyPanel } from "./_components/VerifyPanel"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `Enter your code · ${brandName}` }
}

export default function VerifyPage() {
  return (
    <>
      <AuthHeading title="Check your email" />
      <Suspense fallback={<AuthFormSkeleton />}>
        <VerifyPanel />
      </Suspense>
    </>
  )
}
