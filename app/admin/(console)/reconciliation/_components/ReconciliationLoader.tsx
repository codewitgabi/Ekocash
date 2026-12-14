import Link from "next/link"
import {
  ArrowLeftRightIcon,
  BanknoteIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleCheckIcon,
  CircleSlashIcon,
  HourglassIcon,
  ScaleIcon,
  SearchXIcon,
  TriangleAlertIcon,
} from "lucide-react"

import { ConfirmActionDialog } from "@/components/admin/ConfirmActionDialog"
import { KpiTile } from "@/components/admin/KpiTile"
import { PageHeader } from "@/components/admin/PageHeader"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getReconciliation, MAX_RECON_PAGE, type ReconRun, type ReconTab } from "@/lib/admin/reconciliation"
import { requireStaff } from "@/lib/admin/session"
import { formatDateTime } from "@/lib/dates"
import { formatKobo, formatUnits } from "@/lib/money"
import { cn } from "@/lib/utils"

import { startCheckAction } from "../actions"
import { ReconItemCard } from "./ReconItemCard"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const TAB_LABELS: Record<ReconTab, string> = { open: "Needs a look", resolved: "Resolved" }

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? ""
const day = (d: string) =>
  new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`))
const href = (tab: ReconTab, page = 1) => `/admin/reconciliation?tab=${tab}${page > 1 ? `&page=${page}` : ""}`

function parse(params: Record<string, string | string[] | undefined>): { tab: ReconTab; page: number } {
  const page = Number.parseInt(one(params.page), 10)
  return {
    tab: one(params.tab) === "resolved" ? "resolved" : "open",
    page: Number.isSafeInteger(page) && page > 1 ? Math.min(page, MAX_RECON_PAGE) : 1,
  }
}

const problems = (run: ReconRun) => run.missingHere + run.amountMismatch + run.missingAtFlutterwave

function ranBy(run: ReconRun): string {
  if (run.trigger === "staff") return `started by ${run.staffName ?? "staff"}`
  return run.scope === "stuck" ? "stuck-order re-check" : "nightly"
}

/** Flutterwave's payments compared with the shop's orders, the stuck orders the check re-asked about, and what's left to look at. Admins only. */
export async function ReconciliationLoader({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff(["admin"])
  const { tab, page } = parse(await searchParams)
  const data = await getReconciliation(tab, page)
  if (!data) return <NotConnected />
  const { runs, items, counts, running, pageCount } = data
  // The card shows the last full comparison. 15-minute stuck-order re-checks and a check still running are only in the table.
  const daily = runs.filter((r) => r.scope === "daily")
  const last = daily.find((r) => r.status !== "running") ?? daily[0]

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6">
      <PageHeader
        title="Reconciliation"
        description="Each night Flutterwave's successful payments are compared with ours, and orders stuck waiting for payment are checked again."
        actions={
          running ? (
            <Button size="sm" variant="outline" disabled>
              Checking…
            </Button>
          ) : (
            <ConfirmActionDialog
              trigger="Check now"
              title="Check today's payments now?"
              description="Compares today's Flutterwave payments so far with ours and re-checks stuck orders. Payments it finds are recorded the same way Flutterwave's webhook would record them."
              confirm="Check now"
              success="Check started. Reload in a minute to see what it found."
              action={startCheckAction}
            />
          )
        }
      />

      {last ? <LastRun run={last} /> : <NoRunsYet />}

      <nav aria-label="Items" className="flex w-fit gap-1 rounded-lg bg-muted p-1">
        {(["open", "resolved"] as const).map((t) => (
          <Link
            key={t}
            href={href(t)}
            aria-current={t === tab ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
              t === tab && "bg-background text-foreground shadow-sm"
            )}
          >
            {TAB_LABELS[t]}
            <span className="ml-1.5 text-xs data text-muted-foreground">{counts[t]}</span>
          </Link>
        ))}
      </nav>

      {items.length ? (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.id}>
              <ReconItemCard item={item} />
            </li>
          ))}
        </ul>
      ) : tab === "open" ? (
        <Nothing title="Everything matches" text="Payments that don't agree with Flutterwave show up here after each check." />
      ) : (
        <Nothing title="Nothing resolved yet" text="Items you mark resolved are kept here with your note." />
      )}

      <Pager tab={tab} page={page} pageCount={pageCount} />

      {runs.length > 0 && <RunHistory runs={runs} />}
    </div>
  )
}

function LastRun({ run }: { run: ReconRun }) {
  return (
    <section aria-labelledby="last-run" className="flex flex-col gap-3">
      <h2 id="last-run" className="text-sm text-muted-foreground">
        <span className="font-medium text-foreground">Last full check: {day(run.day)}</span> ·{" "}
        {run.status === "running" ? "running since" : "ran"} {formatDateTime(run.startedAt)}, {ranBy(run)}
      </h2>
      {run.status === "failed" && (
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertTitle>This check didn&apos;t finish</AlertTitle>
          <AlertDescription>{run.error ?? "Something went wrong."} The next check tries again, or start one now.</AlertDescription>
        </Alert>
      )}
      {run.status === "completed" && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
          <KpiTile
            label="Flutterwave payments"
            value={formatUnits(run.flutterwave.count)}
            hint={formatKobo(run.flutterwave.totalKobo)}
            icon={BanknoteIcon}
          />
          <KpiTile label="Matched" value={formatUnits(run.matched)} icon={CircleCheckIcon} />
          <KpiTile
            label="Missing here"
            value={formatUnits(run.missingHere)}
            hint="Paid at Flutterwave, not recorded"
            icon={SearchXIcon}
            tone={run.missingHere ? "warning" : "default"}
          />
          <KpiTile
            label="Amounts differ"
            value={formatUnits(run.amountMismatch)}
            icon={ArrowLeftRightIcon}
            tone={run.amountMismatch ? "warning" : "default"}
          />
          <KpiTile
            label="Not at Flutterwave"
            value={formatUnits(run.missingAtFlutterwave)}
            hint="Recorded here, not paid there"
            icon={CircleSlashIcon}
            tone={run.missingAtFlutterwave ? "warning" : "default"}
          />
          <KpiTile
            label="Stuck orders checked"
            value={formatUnits(run.stuck.checked)}
            hint={`${run.stuck.foundPaid} paid · ${run.stuck.notPaid} not paid${run.stuck.failed ? ` · ${run.stuck.failed} couldn't check` : ""}`}
            icon={HourglassIcon}
          />
        </div>
      )}
    </section>
  )
}

function RunHistory({ runs }: { runs: ReconRun[] }) {
  return (
    <section aria-labelledby="recent-checks" className="mt-4 flex flex-col gap-3">
      <h2 id="recent-checks" className="font-semibold">
        Recent checks
      </h2>
      <div className="overflow-x-auto rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Day checked</TableHead>
              <TableHead>Ran</TableHead>
              <TableHead className="text-right">Flutterwave</TableHead>
              <TableHead className="text-right">Matched</TableHead>
              <TableHead className="text-right">Didn&apos;t match</TableHead>
              <TableHead className="text-right">Stuck orders paid</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {runs.map((run) => (
              <TableRow key={run.id}>
                <TableCell className="font-medium whitespace-nowrap">{day(run.day)}</TableCell>
                <TableCell className="whitespace-nowrap text-muted-foreground">
                  {formatDateTime(run.startedAt)}
                  <span className="block text-xs">{ranBy(run)}</span>
                </TableCell>
                {run.status === "completed" && run.scope === "stuck" ? (
                  <>
                    <TableCell className="text-right text-muted-foreground">—</TableCell>
                    <TableCell className="text-right text-muted-foreground">—</TableCell>
                    <TableCell className={cn("text-right data", run.missingHere > 0 && "font-semibold text-warning")}>
                      {formatUnits(run.missingHere)}
                    </TableCell>
                    <TableCell className="text-right data">
                      {run.stuck.foundPaid} of {run.stuck.checked}
                    </TableCell>
                  </>
                ) : run.status === "completed" ? (
                  <>
                    <TableCell className="text-right data">
                      {formatUnits(run.flutterwave.count)}
                      <span className="block text-xs text-muted-foreground">{formatKobo(run.flutterwave.totalKobo)}</span>
                    </TableCell>
                    <TableCell className="text-right data">{formatUnits(run.matched)}</TableCell>
                    <TableCell className={cn("text-right data", problems(run) > 0 && "font-semibold text-warning")}>
                      {formatUnits(problems(run))}
                    </TableCell>
                    <TableCell className="text-right data">
                      {run.stuck.foundPaid} of {run.stuck.checked}
                    </TableCell>
                  </>
                ) : (
                  <TableCell
                    colSpan={4}
                    className={cn("text-right", run.status === "failed" ? "text-destructive" : "text-muted-foreground")}
                  >
                    {run.status === "failed" ? `Didn't finish: ${run.error ?? "something went wrong"}` : "Running…"}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  )
}

function Pager({ tab, page, pageCount }: { tab: ReconTab; page: number; pageCount: number }) {
  if (pageCount <= 1) return null
  const step = buttonVariants({ variant: "outline", size: "sm" })
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-4">
      {page > 1 ? (
        <Link href={href(tab, page - 1)} className={step}>
          <ChevronLeftIcon data-icon="inline-start" /> Previous
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm text-muted-foreground">
        Page {page} of {pageCount}
      </span>
      {page < pageCount ? (
        <Link href={href(tab, page + 1)} className={step}>
          Next <ChevronRightIcon data-icon="inline-end" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  )
}

function Nothing({ title, text }: { title: string; text: string }) {
  return (
    <Empty className="rounded-lg border py-12">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <CircleCheckIcon />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{text}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

function NoRunsYet() {
  return (
    <p className="rounded-lg border bg-card px-4 py-3 text-sm text-muted-foreground">
      No checks have run yet. The first runs tonight at 2:00 am, or start one now.
    </p>
  )
}

function NotConnected() {
  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6">
      <PageHeader title="Reconciliation" description="Flutterwave's payments compared with ours, every night." />
      <Empty className="rounded-lg border py-12">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ScaleIcon />
          </EmptyMedia>
          <EmptyTitle>Reconciliation isn&apos;t available yet</EmptyTitle>
          <EmptyDescription>
            The nightly payment check isn&apos;t connected to the console yet. Until it is, check a payment that seems stuck in the
            Flutterwave dashboard, using the order&apos;s ref.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  )
}
