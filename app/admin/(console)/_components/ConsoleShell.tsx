import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { deliverySummary } from "@/lib/admin/delivery"
import { openReconciliationCount } from "@/lib/admin/reconciliation"
import { disputeCount } from "@/lib/admin/refunds"
import { reviewCount } from "@/lib/admin/review"
import { getStaff } from "@/lib/admin/session"
import { getSiteSettings } from "@/lib/settings"
import { getShopStatus } from "@/lib/shop-status"

import { AdminSidebar } from "./AdminSidebar"
import { StaffAlerts } from "./StaffAlerts"

/** Reads the signed-in staff member and lays out the console around the page. */
export async function ConsoleShell({ children }: { children: React.ReactNode }) {
  const [staff, settings, cookieStore] = await Promise.all([getStaff(), getSiteSettings(), cookies()])
  if (!staff) redirect("/admin/login")
  const { deliveryPaused, counts } = staff.role === "admin" ? await adminState() : await reportingState()

  return (
    <SidebarProvider defaultOpen={cookieStore.get("sidebar_state")?.value !== "false"}>
      {staff.role !== "reporting" && <StaffAlerts />}
      <AdminSidebar
        brandName={settings.brandName}
        staff={{ name: staff.name, email: staff.email, role: staff.role }}
        deliveryPaused={deliveryPaused}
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

type ShellState = { deliveryPaused: boolean; counts: Record<string, number> }

/**
 * Admins see waiting items per page, and the delivery state from the same read. If the delivery
 * controls can't be read, the console still loads, with the public status and no count.
 */
async function adminState(): Promise<ShellState> {
  const [delivery, review, disputes, recon] = await Promise.all([
    deliverySummary(),
    reviewCount(),
    disputeCount(),
    openReconciliationCount(),
  ])
  const paused = delivery ? delivery.paused : (await getShopStatus()).delivery === "paused"
  return {
    deliveryPaused: paused,
    counts: {
      "/admin/deliveries": delivery?.unconfirmed ?? 0,
      "/admin/review": review,
      "/admin/refunds": disputes,
      "/admin/reconciliation": recon,
    },
  }
}

/** Reporting staff can't read delivery controls, so they get the public status. */
async function reportingState(): Promise<ShellState> {
  const status = await getShopStatus()
  return { deliveryPaused: status.delivery === "paused", counts: {} }
}
