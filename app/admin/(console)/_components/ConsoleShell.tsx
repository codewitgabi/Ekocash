import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { openReconciliationCount } from "@/lib/admin/reconciliation"
import { disputeCount } from "@/lib/admin/refunds"
import { reviewCount } from "@/lib/admin/review"
import { getStaff } from "@/lib/admin/session"
import { getSiteSettings } from "@/lib/settings"

import { AdminSidebar } from "./AdminSidebar"
import { StaffAlerts } from "./StaffAlerts"

/** Reads the signed-in staff member and lays out the console around the page. */
export async function ConsoleShell({ children }: { children: React.ReactNode }) {
  const [staff, settings, cookieStore] = await Promise.all([getStaff(), getSiteSettings(), cookies()])
  if (!staff) redirect("/admin/login")
  const counts: Record<string, number> =
    staff.role === "admin"
      ? await Promise.all([reviewCount(), disputeCount(), openReconciliationCount()]).then(([review, disputes, recon]) => ({
          "/admin/review": review,
          "/admin/refunds": disputes,
          "/admin/reconciliation": recon,
        }))
      : {}

  return (
    <SidebarProvider defaultOpen={cookieStore.get("sidebar_state")?.value !== "false"}>
      {staff.role !== "reporting" && <StaffAlerts />}
      <AdminSidebar
        brandName={settings.brandName}
        staff={{ name: staff.name, email: staff.email, role: staff.role }}
        shopClosed={settings.closure !== null}
        counts={counts}
      />
      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-12 items-center gap-2 border-b bg-background/95 px-3 backdrop-blur md:hidden">
          <SidebarTrigger className="size-10" />
          <span className="text-sm font-semibold">{settings.brandName} Admin</span>
        </header>
        <main id="main" className="flex flex-1 flex-col">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
