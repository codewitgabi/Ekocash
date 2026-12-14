import { ActivityIcon, BanknoteIcon, ListOrderedIcon, ReceiptTextIcon, TimerIcon, TriangleAlertIcon } from "lucide-react"

import Link from "next/link"

import { AuditList } from "@/components/admin/AuditList"
import { FloatAccountCard } from "@/components/admin/FloatAccountCard"
import { KpiTile } from "@/components/admin/KpiTile"
import { PageHeader } from "@/components/admin/PageHeader"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { getOverview, startOfLagosDay } from "@/lib/admin/overview"
import { requireStaff } from "@/lib/admin/session"
import { formatDate } from "@/lib/dates"
import { formatKobo } from "@/lib/money"
import { requestTime } from "@/lib/server-time"
import { getAdminSettings } from "@/lib/admin/settings"

import { ShopStatusCard } from "./ShopStatusCard"

/** Admin overview: today's numbers, open/closed, recent staff activity. */
export async function Overview() {
  await requireStaff(["admin"])
  const now = await requestTime()
  const [settings, overview] = await Promise.all([getAdminSettings(), getOverview()])
  const { today, inQueue, needAttention, float, recentActivity: activity } = overview
  const attention = needAttention.flagged + needAttention.failed + needAttention.disputed

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      <PageHeader title="Overview" description={`Today, ${formatDate(now)} (Lagos time)`} />

      <section aria-label="Today's numbers" className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <KpiTile label="Paid orders" value={today.paidOrders} icon={ReceiptTextIcon} />
        <KpiTile label="Revenue" value={formatKobo(today.revenueKobo)} icon={BanknoteIcon} />
        <KpiTile label="In queue" value={inQueue} hint="Waiting or being delivered" icon={ListOrderedIcon} />
        <KpiTile
          label="Median delivery"
          value={today.medianDeliveryMinutes === null ? "—" : `${today.medianDeliveryMinutes} min`}
          hint={today.medianDeliveryMinutes === null ? "No deliveries yet today" : "Paid to delivered"}
          icon={TimerIcon}
        />
        <KpiTile
          label="Need attention"
          value={attention}
          hint={
            attention > 0
              ? `${needAttention.flagged} flagged · ${needAttention.failed} failed · ${needAttention.disputed} disputed`
              : "Flagged, failed or disputed"
          }
          icon={TriangleAlertIcon}
          tone={attention > 0 ? "warning" : "default"}
        />
      </section>

      {float.length > 0 && (
        <section aria-labelledby="float-heading" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="float-heading" className="text-sm font-semibold">
              Float
            </h2>
            <Link href="/admin/float" className="text-sm text-link underline-offset-4 hover:underline">
              Top up or count
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {float.map((account) => (
              <FloatAccountCard key={account.id} account={account} lowUnits={settings.lowFloatUnits ?? 0} />
            ))}
          </div>
        </section>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <ShopStatusCard closure={settings.closure} hoursLabel={settings.hoursLabel} />

        <section aria-labelledby="activity-heading" className="rounded-lg border bg-card p-4">
          <h2 id="activity-heading" className="text-sm font-semibold">
            Recent activity
          </h2>
          {activity.length > 0 ? (
            <AuditList entries={activity} since={startOfLagosDay(now)} />
          ) : (
            <Empty className="py-8">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ActivityIcon />
                </EmptyMedia>
                <EmptyTitle>No activity yet</EmptyTitle>
                <EmptyDescription>Staff sign-ins and order actions show up here.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </section>
      </div>
    </div>
  )
}
