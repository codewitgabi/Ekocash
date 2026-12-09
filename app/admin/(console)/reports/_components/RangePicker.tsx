"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"

import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { addDays, RANGE_PRESETS, rangeQuery, type ReportRange } from "@/lib/admin/report-range"
import { cn } from "@/lib/utils"

/** Preset ranges ending today, or any from/to. The range lives in the URL. */
export function RangePicker({ range, today }: { range: ReportRange; today: string }) {
  const router = useRouter()

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-3">
      <nav aria-label="Quick ranges" className="flex flex-wrap gap-1">
        {RANGE_PRESETS.map((days) => {
          const preset = { from: addDays(today, -(days - 1)), to: today }
          const active = range.to === today && range.from === preset.from
          return (
            <Link
              key={days}
              href={`/admin/reports${rangeQuery(preset)}`}
              aria-current={active ? "true" : undefined}
              className={cn(buttonVariants({ variant: active ? "secondary" : "ghost", size: "sm" }), "h-9")}
            >
              Last {days} days
            </Link>
          )
        })}
      </nav>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          router.push(`/admin/reports${rangeQuery({ from: String(data.get("from")), to: String(data.get("to")) })}`)
        }}
      >
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="report-from" className="text-xs text-muted-foreground">
            From
          </Label>
          <Input id="report-from" name="from" type="date" defaultValue={range.from} max={today} required className="h-9 w-40" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="report-to" className="text-xs text-muted-foreground">
            To
          </Label>
          <Input id="report-to" name="to" type="date" defaultValue={range.to} max={today} required className="h-9 w-40" />
        </div>
        <Button type="submit" size="sm" variant="outline" className="h-9">
          Show
        </Button>
      </form>
    </div>
  )
}
