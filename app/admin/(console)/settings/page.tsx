import { Suspense } from "react"
import type { Metadata } from "next"

import { SettingsLoader } from "./_components/SettingsLoader"
import { SettingsSkeleton } from "./_components/SettingsSkeleton"

export const metadata: Metadata = { title: "Settings" }

export default function SettingsPage({ searchParams }: PageProps<"/admin/settings">) {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <SettingsLoader searchParams={searchParams} />
    </Suspense>
  )
}
