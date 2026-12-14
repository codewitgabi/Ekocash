import { Suspense } from "react"

import { CompactFooter } from "@/components/layout/CompactFooter"
import { Footer } from "@/components/layout/Footer"
import { Header } from "@/components/layout/Header"
import { HeaderAccount } from "@/components/layout/HeaderAccount"
import { HeaderDeliveryStatus } from "@/components/layout/HeaderDeliveryStatus"
import { MobileAccount } from "@/components/layout/MobileAccount"
import { NoticeBanner } from "@/components/layout/NoticeBanner"
import { StatusBanners } from "@/components/layout/StatusBanners"
import { getSiteSettings } from "@/lib/settings"

/**
 * Customer page frame: skip link, banners, the sticky header, the page and
 * a footer. Public pages get the full footer; signed-in pages a compact one.
 */
export async function ShopShell({ footer, children }: { footer: "full" | "compact"; children: React.ReactNode }) {
  const settings = await getSiteSettings()

  return (
    <div className="flex min-h-svh flex-1 flex-col">
      <a
        href="#main"
        className="sr-only z-[60] rounded-full bg-foreground px-4 py-2 text-background focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      {/* The delivery status is fetched at request time, so it streams in on its own. */}
      <Suspense fallback={null}>
        <StatusBanners />
      </Suspense>
      <NoticeBanner message={settings.notice} />
      <Header
        brandName={settings.brandName}
        deliveryStatus={
          <Suspense fallback={null}>
            <HeaderDeliveryStatus />
          </Suspense>
        }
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
      {footer === "full" ? <Footer settings={settings} /> : <CompactFooter />}
    </div>
  )
}
