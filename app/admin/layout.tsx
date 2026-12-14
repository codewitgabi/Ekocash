import type { Metadata } from "next"

import { getSiteSettings } from "@/lib/settings"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return {
    title: { template: `%s · ${brandName} Admin`, default: `${brandName} Admin` },
    robots: { index: false, follow: false },
    // Its own app on the Home Screen, opening at the console (iPhone needs this for notifications).
    manifest: "/admin/manifest.webmanifest",
    appleWebApp: { title: `${brandName} Admin`, statusBarStyle: "default" },
  }
}

/** Staff area. Sign-in pages and the console each add their own layout. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return children
}
