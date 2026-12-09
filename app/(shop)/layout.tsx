import { Suspense } from "react"

import { Footer } from "@/components/layout/Footer"
import { Header } from "@/components/layout/Header"
import { HeaderAccount } from "@/components/layout/HeaderAccount"
import { MobileAccount } from "@/components/layout/MobileAccount"
import { NoticeBanner } from "@/components/layout/NoticeBanner"
import { getSiteSettings } from "@/lib/settings"

/**
 * Customer-facing layout: banners, then the sticky header, the page and
 * the footer.
 */
export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSiteSettings()

  return (
    <div className="flex min-h-svh flex-1 flex-col">
      <a
        href="#main"
        className="sr-only z-[60] rounded-full bg-foreground px-4 py-2 text-background focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <NoticeBanner message={settings.notice} />
      <Header
        brandName={settings.brandName}
        account={
          <Suspense fallback={<span aria-hidden="true" className="h-11 w-[5.5rem]" />}>
            <HeaderAccount />
          </Suspense>
        }
        mobileAccount={
          <Suspense fallback={<span aria-hidden="true" className="block h-12" />}>
            <MobileAccount />
          </Suspense>
        }
      />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer settings={settings} />
    </div>
  )
}
