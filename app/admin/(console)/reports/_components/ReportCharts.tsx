"use client"

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"

import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import type { DayRow } from "@/lib/admin/reports"
import { formatKobo, formatUnits } from "@/lib/money"
import { cn } from "@/lib/utils"

type Kind = "count" | "naira" | "percent" | "minutes" | "units"
type Metric = { key: keyof DayRow; title: string; kind: Kind; form: "bar" | "line" | "area"; empty?: string; wide?: boolean }

/** One measure per chart, all in the same accent; values in text colours, never the series colour. */
const METRICS: Metric[] = [
  { key: "paidOrders", title: "Paid orders", kind: "count", form: "bar" },
  { key: "revenueKobo", title: "Revenue", kind: "naira", form: "bar" },
  { key: "marginKobo", title: "Margin", kind: "naira", form: "bar", empty: "Record what top-ups cost on the Float page to see margin." },
  { key: "medianDeliveryMinutes", title: "Median delivery time", kind: "minutes", form: "line", empty: "No deliveries in this range." },
  { key: "refundRate", title: "Refund rate", kind: "percent", form: "line", empty: "No paid orders in this range." },
  { key: "failureRate", title: "Delivery failure rate", kind: "percent", form: "line", empty: "No deliveries in this range." },
  { key: "floatEnd", title: "Float at end of day", kind: "units", form: "area", empty: "No float accounts set up.", wide: true },
]

const shortDate = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", timeZone: "UTC" })
const dayLabel = (d: string) => shortDate.format(new Date(`${d}T00:00:00Z`))

function format(kind: Kind, value: number, axis = false): string {
  switch (kind) {
    case "naira": {
      // Kobo in, naira out; axes abbreviate (₦1.2m, ₦80k).
      const naira = value / 100
      if (!axis || Math.abs(naira) < 1000) return formatKobo(Math.round(value))
      const sign = naira < 0 ? "-" : ""
      const abs = Math.abs(naira)
      if (abs >= 1_000_000) return `${sign}₦${Math.round(abs / 100_000) / 10}m`
      return abs < 10_000 ? `${sign}₦${Math.round(abs / 100) / 10}k` : `${sign}₦${Math.round(abs / 1000)}k`
    }
    case "percent":
      return `${Math.round(value * 1000) / 10}%`
    case "minutes":
      return `${value} min`
    case "units":
      return axis && value >= 1_000_000
        ? `${Math.round(value / 100_000) / 10}m`
        : axis && value >= 1000
          ? `${Math.round(value / 1000)}k`
          : formatUnits(value)
    default:
      return formatUnits(value)
  }
}

/** A round top for rate axes: 5%, 10%, 20%, 25%, 50% or 100%. */
function niceRateMax(max: number): number {
  return [0.05, 0.1, 0.2, 0.25, 0.5, 1].find((step) => max <= step) ?? 1
}

const config = { value: { label: "Value", color: "var(--chart-1)" } } satisfies ChartConfig

function MetricChart({ metric, days }: { metric: Metric; days: DayRow[] }) {
  const data = days.map((d) => ({ date: d.date, value: d[metric.key] as number | null }))
  const allNull = data.every((d) => d.value === null)
  const tick = (v: string) => dayLabel(v)
  const common = (
    <>
      <CartesianGrid vertical={false} strokeWidth={1} />
      <XAxis
        dataKey="date"
        tickLine={false}
        axisLine={false}
        tickMargin={8}
        tickFormatter={tick}
        interval="preserveStartEnd"
        minTickGap={16}
      />
      <YAxis
        tickLine={false}
        axisLine={false}
        width={52}
        tickFormatter={(v: number) => format(metric.kind, v, true)}
        domain={metric.kind === "percent" ? [0, (max: number) => niceRateMax(max)] : [(min: number) => Math.min(0, min), "auto"]}
        allowDecimals={metric.kind === "percent"}
      />
      <ChartTooltip
        cursor={metric.form === "bar" ? { fillOpacity: 0.4 } : true}
        content={
          <ChartTooltipContent
            hideIndicator
            labelFormatter={(_, payload) => dayLabel(String(payload?.[0]?.payload?.date ?? ""))}
            formatter={(value) => (
              <span className="data font-medium text-foreground">
                {value === null || value === undefined ? "—" : format(metric.kind, Number(value))}
              </span>
            )}
          />
        }
      />
    </>
  )

  return (
    <section aria-label={metric.title} className={cn("flex flex-col gap-2 rounded-lg border bg-card p-4", metric.wide && "md:col-span-2")}>
      <h3 className="text-sm font-semibold">{metric.title}</h3>
      {allNull ? (
        <p className="flex aspect-[2/1] items-center justify-center text-center text-sm text-muted-foreground">
          {metric.empty ?? "Nothing in this range."}
        </p>
      ) : (
        <ChartContainer config={config} className={cn("w-full", metric.wide ? "aspect-[2/1] md:aspect-[4/1]" : "aspect-[2/1]")}>
          {metric.form === "bar" ? (
            <BarChart data={data} margin={{ left: 0, right: 4, top: 8 }} barCategoryGap={2}>
              {common}
              <Bar dataKey="value" fill="var(--color-value)" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
            </BarChart>
          ) : metric.form === "line" ? (
            <LineChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
              {common}
              <Line
                dataKey="value"
                type="linear"
                stroke="var(--color-value)"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
                connectNulls={false}
                isAnimationActive={false}
              />
            </LineChart>
          ) : (
            <AreaChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
              {common}
              <Area
                dataKey="value"
                type="stepAfter"
                stroke="var(--color-value)"
                strokeWidth={2}
                fill="var(--color-value)"
                fillOpacity={0.1}
                activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
                isAnimationActive={false}
              />
            </AreaChart>
          )}
        </ChartContainer>
      )}
    </section>
  )
}

export function ReportCharts({ days }: { days: DayRow[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {METRICS.map((metric) => (
        <MetricChart key={metric.key} metric={metric} days={days} />
      ))}
    </div>
  )
}
