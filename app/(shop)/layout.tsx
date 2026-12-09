import { Footer } from "@/components/layout/Footer"
import { Header } from "@/components/layout/Header"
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
      <Header brandName={settings.brandName} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer settings={settings} />
    </div>
  )
}
