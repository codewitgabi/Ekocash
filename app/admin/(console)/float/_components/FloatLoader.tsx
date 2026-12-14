import Link from "next/link"
import { ChevronLeftIcon, ChevronRightIcon, CoinsIcon } from "lucide-react"

import { FloatAccountCard } from "@/components/admin/FloatAccountCard"
import { PageHeader } from "@/components/admin/PageHeader"
import { buttonVariants } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { getFloat, getLedger } from "@/lib/admin/float"
import { requireStaff } from "@/lib/admin/session"
import { formatUnits } from "@/lib/money"

import { AddAccountDialog } from "./AddAccountDialog"
import { LedgerTable } from "./LedgerTable"
import { ReconcileDialog } from "./ReconcileDialog"
import { TopUpDialog } from "./TopUpDialog"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

/** Float accounts, top-ups, counts against the game, and the ledger. Admins only. */
export async function FloatLoader({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff(["admin"])
  const rawPage = (await searchParams).page
  const page = Number.parseInt(String(Array.isArray(rawPage) ? rawPage[0] : (rawPage ?? "1")), 10) || 1
  const [float, ledger] = await Promise.all([getFloat(), getLedger(page)])
  // null until an admin saves Operations in Settings; while null, nothing is marked low.
  const lowFloatUnits = float.lowFloatUnits
  const accounts = float.accounts
  const options = accounts.map((a) => ({ id: a.id, label: a.label }))

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      <PageHeader
        title="Float"
        description={
          lowFloatUnits === null
            ? "Game cash on hand. Set a low-float warning in Settings › Operations to mark accounts running low."
            : `Game cash on hand. Accounts with less than ${formatUnits(lowFloatUnits)} available are marked low.`
        }
        actions={
          accounts.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <AddAccountDialog variant="outline" />
              <TopUpDialog accounts={options} />
            </div>
          )
        }
      />

      {accounts.length > 0 ? (
        <section aria-label="Float accounts" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {accounts.map((account) => (
            <FloatAccountCard
              key={account.id}
              account={account}
              lowUnits={lowFloatUnits ?? 0}
              action={<ReconcileDialog account={account} />}
            />
          ))}
        </section>
      ) : (
        <Empty className="rounded-lg border py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CoinsIcon />
            </EmptyMedia>
            <EmptyTitle>No float accounts yet</EmptyTitle>
            <EmptyDescription>Add each in-game account you send game cash from, then record what&apos;s in it.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <AddAccountDialog variant="default" />
          </EmptyContent>
        </Empty>
      )}

      {ledger.total > 0 && (
        <section aria-labelledby="ledger-heading" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="ledger-heading" className="text-sm font-semibold">
              Ledger
            </h2>
            <p className="text-xs text-muted-foreground">Every change, newest first. Entries can&apos;t be edited or removed.</p>
          </div>
          <LedgerTable entries={ledger.entries} />
          {ledger.pageCount > 1 && (
            <nav aria-label="Ledger pages" className="flex items-center justify-between gap-4">
              {ledger.page > 1 ? (
                <Link href={`/admin/float?page=${ledger.page - 1}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                  <ChevronLeftIcon data-icon="inline-start" /> Newer
                </Link>
              ) : (
                <span />
              )}
              <span className="text-sm text-muted-foreground">
                Page {ledger.page} of {ledger.pageCount}
              </span>
              {ledger.page < ledger.pageCount ? (
                <Link href={`/admin/float?page=${ledger.page + 1}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                  Older <ChevronRightIcon data-icon="inline-end" />
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </section>
      )}
    </div>
  )
}
