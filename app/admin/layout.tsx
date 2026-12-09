import type { Metadata } from "next"

import { getSiteSettings } from "@/lib/settings"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return {
    title: { template: `%s · ${brandName} Admin`, default: `${brandName} Admin` },
    robots: { index: false, follow: false },
  }
}

/** Staff area. Sign-in pages and the console each add their own layout. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return children
}
