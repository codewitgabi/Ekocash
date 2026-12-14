import {
  BanknoteIcon,
  ChartColumnIcon,
  PercentIcon,
  ReceiptTextIcon,
  RotateCcwIcon,
  TimerIcon,
  TrendingUpIcon,
  DownloadIcon,
} from "lucide-react"

import { KpiTile } from "@/components/admin/KpiTile"
import { PageHeader } from "@/components/admin/PageHeader"
import { buttonVariants } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { lagosDay, MAX_REPORT_DAYS, parseReportRange, rangeQuery } from "@/lib/admin/report-range"
import { buildReport, type ReportTotals } from "@/lib/admin/reports"
import { requireStaff } from "@/lib/admin/session"
import { formatKobo, formatUnits } from "@/lib/money"
import { requestTime } from "@/lib/server-time"

import { RangePicker } from "./RangePicker"
import { ReportCharts } from "./ReportCharts"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const longDate = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
const shortDate = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", timeZone: "UTC" })
const fmt = (d: string, f = longDate) => f.format(new Date(`${d}T00:00:00Z`))
const pct = (rate: number | null) => (rate === null ? "—" : `${Math.round(rate * 1000) / 10}%`)

/** "Up 12%" for amounts, "up 1.5 points" for rates, "2 min faster" for times; null when there's nothing to compare. */
function change(key: keyof ReportTotals, now: ReportTotals, before: ReportTotals): string | null {
  const a = now[key]
  const b = before[key]
  if (a === null || b === null) return null
  if (key === "refundRate" || key === "failureRate") {
    const points = Math.round(((a as number) - (b as number)) * 1000) / 10
    return points === 0 ? "Same as before" : `${points > 0 ? "Up" : "Down"} ${Math.abs(points)} points`
  }
  if (key === "medianDeliveryMinutes") {
    const diff = (a as number) - (b as number)
    return diff === 0 ? "Same as before" : `${Math.abs(diff)} min ${diff < 0 ? "faster" : "slower"}`
  }
  if (b === 0) return a === 0 ? "Same as before" : null
  const p = Math.round((((a as number) - (b as number)) / Math.abs(b as number)) * 100)
  return p === 0 ? "Same as before" : `${p > 0 ? "Up" : "Down"} ${Math.abs(p)}%`
}

/** Daily numbers for a date range, with charts and a table. Admins and the reporting role. */
export async function ReportsLoader({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff(["admin", "reporting"])
  const now = await requestTime()
  const range = parseReportRange(await searchParams, now)
  const report = await buildReport(range)
  if (!report) return <ReportsNotConnected />
  const { days, totals, previous, previousRange } = report
  const vs = `vs ${fmt(previousRange.from, shortDate)} – ${fmt(previousRange.to, shortDate)}`
  const hint = (key: keyof ReportTotals) => {
    const c = change(key, totals, previous)
    return c ? `${c} ${vs}` : undefined
  }

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6">
      <PageHeader
        title="Reports"
        description={`${fmt(range.from)} – ${fmt(range.to)}, by Lagos day. Up to ${MAX_REPORT_DAYS} days at a time.`}
        actions={
          <a href={`/admin/reports/export${rangeQuery(range)}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
            <DownloadIcon data-icon="inline-start" />
            Export CSV
          </a>
        }
      />
      <RangePicker key={rangeQuery(range)} range={range} today={lagosDay(now)} />

      <section aria-label="Totals for the range" className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <KpiTile label="Paid orders" value={formatUnits(totals.paidOrders)} hint={hint("paidOrders")} icon={ReceiptTextIcon} />
        <KpiTile label="Revenue" value={formatKobo(totals.revenueKobo)} hint={hint("revenueKobo")} icon={BanknoteIcon} />
        <KpiTile
          label="Margin"
          value={totals.marginKobo === null ? "—" : formatKobo(totals.marginKobo)}
          hint={totals.marginKobo === null ? "Needs top-up costs" : hint("marginKobo")}
          icon={TrendingUpIcon}
        />
        <KpiTile label="Refund rate" value={pct(totals.refundRate)} hint={hint("refundRate")} icon={RotateCcwIcon} />
        <KpiTile label="Failure rate" value={pct(totals.failureRate)} hint={hint("failureRate")} icon={PercentIcon} />
        <KpiTile
          label="Median delivery"
          value={totals.medianDeliveryMinutes === null ? "—" : `${totals.medianDeliveryMinutes} min`}
          hint={hint("medianDeliveryMinutes")}
          icon={TimerIcon}
        />
      </section>

      <ReportCharts days={days} />

      <section aria-labelledby="daily-heading" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="daily-heading" className="text-sm font-semibold">
            Daily summary
          </h2>
          <p className="text-xs text-muted-foreground">
            Margin leaves out refunded orders. Refund rate is of orders paid that day; failure rate is of deliveries finished that day.
          </p>
        </div>
        <div className="overflow-x-auto rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Paid</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
                <TableHead className="text-right">Margin</TableHead>
                <TableHead className="text-right">Refunds</TableHead>
                <TableHead className="text-right">Delivered</TableHead>
                <TableHead className="text-right">Failed</TableHead>
                <TableHead className="text-right">Median delivery</TableHead>
                <TableHead className="text-right">Float at close</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...days].reverse().map((d) => (
                <TableRow key={d.date}>
                  <TableCell className="whitespace-nowrap">{fmt(d.date)}</TableCell>
                  <TableCell className="text-right data">{d.paidOrders}</TableCell>
                  <TableCell className="text-right data">{formatKobo(d.revenueKobo)}</TableCell>
                  <TableCell className="text-right data">{d.marginKobo === null ? "—" : formatKobo(d.marginKobo)}</TableCell>
                  <TableCell className="text-right data">
                    {d.refunded}
                    {d.refundRate !== null && <span className="text-muted-foreground"> ({pct(d.refundRate)})</span>}
                  </TableCell>
                  <TableCell className="text-right data">{d.delivered}</TableCell>
                  <TableCell className="text-right data">
                    {d.failed}
                    {d.failureRate !== null && <span className="text-muted-foreground"> ({pct(d.failureRate)})</span>}
                  </TableCell>
                  <TableCell className="text-right data">
                    {d.medianDeliveryMinutes === null ? "—" : `${d.medianDeliveryMinutes} min`}
                  </TableCell>
                  <TableCell className="text-right data">{d.floatEnd === null ? "—" : formatUnits(d.floatEnd)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  )
}

/** Shown while the backend's reports API isn't connected, rather than zeros that look like real figures. */
function ReportsNotConnected() {
  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6">
      <PageHeader title="Reports" description="Daily numbers by Lagos day." />
      <Empty className="rounded-lg border py-12">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ChartColumnIcon />
          </EmptyMedia>
          <EmptyTitle>Reports aren&apos;t available yet</EmptyTitle>
          <EmptyDescription>
            Orders and payments are now kept by the backend, and its reports aren&apos;t connected to the console yet. Until they are, use
            the Orders page and its CSV export.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  )
}
