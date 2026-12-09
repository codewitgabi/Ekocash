import { Suspense } from "react"
import type { Metadata } from "next"

import { getSiteSettings } from "@/lib/settings"

import { AuthFormSkeleton } from "../_components/AuthFormSkeleton"
import { AuthHeading } from "../_components/AuthHeading"
import { WelcomePanel } from "./_components/WelcomePanel"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `Welcome · ${brandName}` }
}

export default function WelcomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <>
      <AuthHeading title="Welcome. One quick step.">
        <p>Confirm a couple of things before your first order. It takes a few seconds.</p>
      </AuthHeading>
      <Suspense fallback={<AuthFormSkeleton />}>
        <WelcomePanel searchParams={searchParams} />
      </Suspense>
    </>
  )
}
