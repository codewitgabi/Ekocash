import Link from "next/link"
import { ActivityIcon, BanknoteIcon, CircleCheckIcon, GaugeIcon, ReceiptTextIcon, TimerIcon, TriangleAlertIcon } from "lucide-react"

import { AuditList } from "@/components/admin/AuditList"
import { FloatAccountCard } from "@/components/admin/FloatAccountCard"
import { KpiTile } from "@/components/admin/KpiTile"
import { PageHeader } from "@/components/admin/PageHeader"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { getDeliveryControl } from "@/lib/admin/delivery"
import { getOverview, startOfLagosDay } from "@/lib/admin/overview"
import { getAdminSettings } from "@/lib/admin/settings"
import { requireStaff } from "@/lib/admin/session"
import { formatDate } from "@/lib/dates"
import { formatKobo, formatMoney } from "@/lib/money"
import { requestTime } from "@/lib/server-time"

import { formatRate } from "./delivery-format"
import { DeliveryStatusCard } from "./DeliveryStatusCard"
import { GameSignInBanner } from "./GameSignInBanner"

const link = "text-link underline-offset-4 hover:underline"

/** Admin overview: today's numbers, float, automatic delivery, recent staff activity. */
export async function Overview() {
  await requireStaff(["admin"])
  const now = await requestTime()
  const [settings, overview, control] = await Promise.all([getAdminSettings(), getOverview(), getDeliveryControl()])
  const { today, needAttention, float, recentActivity: activity } = overview
  const attention = needAttention.unconfirmed + needAttention.onHold + needAttention.flagged

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      <PageHeader title="Overview" description={`Today, ${formatDate(now)} (Lagos time)`} />
      <GameSignInBanner session={control.gameSession} />

      <section aria-label="Today's numbers" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <KpiTile label="Orders today" value={today.paidOrders} hint="Paid" icon={ReceiptTextIcon} />
        <KpiTile
          label="Revenue today"
          value={formatKobo(today.revenueKobo)}
          hint={today.revenuePesewas > 0 ? `Plus ${formatMoney(today.revenuePesewas, "GHS")} in cedis` : undefined}
          icon={BanknoteIcon}
        />
        <KpiTile
          label="Delivered automatically"
          value={today.deliveredAuto}
          hint="Orders sent with no one stepping in"
          icon={CircleCheckIcon}
        />
        <KpiTile
          label="Delivery success"
          value={formatRate(today.successRate)}
          hint={today.successRate === null ? "No deliveries finished yet today" : "Of deliveries finished today"}
          icon={GaugeIcon}
        />
        <KpiTile
          label="Median delivery"
          value={today.medianDeliveryMinutes === null ? "—" : `${today.medianDeliveryMinutes} min`}
          hint={today.medianDeliveryMinutes === null ? "No deliveries yet today" : "Paid to delivered"}
          icon={TimerIcon}
        />
        <KpiTile
          label="Needs attention"
          value={attention}
          hint={
            <>
              <Link href="/admin/deliveries" className={link}>
                {needAttention.unconfirmed} unconfirmed
              </Link>
              {" · "}
              <Link href="/admin/deliveries?tab=on_hold" className={link}>
                {needAttention.onHold} on hold
              </Link>
              {" · "}
              <Link href="/admin/review" className={link}>
                {needAttention.flagged} flagged
              </Link>
            </>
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
              <FloatAccountCard key={account.id} account={account} lowUnits={settings.delivery?.lowFloatUnits ?? 0} />
            ))}
          </div>
        </section>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <DeliveryStatusCard control={control} />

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
