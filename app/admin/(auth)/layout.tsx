import { Wordmark } from "@/components/layout/Wordmark"
import { getSiteSettings } from "@/lib/settings"

/** Staff sign-in: a narrow centred column, no shop header or footer. */
export default async function AdminAuthLayout({ children }: { children: React.ReactNode }) {
  const { brandName } = await getSiteSettings()

  return (
    <main id="main" className="flex min-h-svh flex-col items-center justify-center px-5 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-2">
          <Wordmark brandName={brandName} href="/admin/login" />
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">Staff</span>
        </div>
        {children}
      </div>
      <p className="mt-12 max-w-sm text-center text-xs text-muted-foreground">
        For {brandName} staff only. Sign-ins and actions are recorded.
      </p>
    </main>
  )
}
