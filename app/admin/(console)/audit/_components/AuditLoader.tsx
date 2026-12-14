import Link from "next/link"
import { ChevronLeftIcon, ChevronRightIcon, ScrollTextIcon } from "lucide-react"

import { PageHeader } from "@/components/admin/PageHeader"
import { buttonVariants } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { getAuditPage } from "@/lib/admin/audit"
import { auditQuery, parseAuditFilters } from "@/lib/admin/audit-filters"
import { requireStaff } from "@/lib/admin/session"

import { AuditFilterForm } from "./AuditFilterForm"
import { AuditTable } from "./AuditTable"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

/** Read-only log of every staff and system action. Admins only. */
export async function AuditLoader({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff(["admin"])
  const filters = parseAuditFilters(await searchParams)
  const result = await getAuditPage({
    actor: filters.actor,
    action: filters.action,
    orderRef: filters.order,
    from: filters.from,
    to: filters.to,
    page: filters.page,
  })
  if (!result) return <AuditNotConnected />
  const { entries, total, page, pageCount, actors, actions } = result
  const filtered = auditQuery({ ...filters, page: 1 }) !== ""
  const step = buttonVariants({ variant: "outline", size: "sm" })

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6">
      <PageHeader
        title="Audit log"
        description={`${total} ${total === 1 ? "entry" : "entries"}${filtered ? " match" : ""}. Read-only: entries can't be changed or removed.`}
      />

      <AuditFilterForm key={auditQuery({ ...filters, page: 1 })} filters={filters} actors={actors} actions={actions} />

      {entries.length > 0 ? (
        <>
          <AuditTable entries={entries} />
          {pageCount > 1 && (
            <nav aria-label="Pages" className="flex items-center justify-between gap-4">
              {page > 1 ? (
                <Link href={`/admin/audit${auditQuery(filters, { page: page - 1 })}`} className={step}>
                  <ChevronLeftIcon data-icon="inline-start" /> Newer
                </Link>
              ) : (
                <span />
              )}
              <span className="text-sm text-muted-foreground">
                Page {page} of {pageCount}
              </span>
              {page < pageCount ? (
                <Link href={`/admin/audit${auditQuery(filters, { page: page + 1 })}`} className={step}>
                  Older <ChevronRightIcon data-icon="inline-end" />
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </>
      ) : (
        <Empty className="rounded-lg border py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ScrollTextIcon />
            </EmptyMedia>
            <EmptyTitle>{filtered ? "Nothing matches" : "Nothing recorded yet"}</EmptyTitle>
            <EmptyDescription>
              {filtered ? <Link href="/admin/audit">Clear the filters</Link> : "Sign-ins and every staff action are recorded here."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </div>
  )
}

/** Shown while the backend's audit endpoint isn't connected; points to where entries are visible meanwhile. */
function AuditNotConnected() {
  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6">
      <PageHeader title="Audit log" description="Every staff and system action. Read-only." />
      <Empty className="rounded-lg border py-12">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ScrollTextIcon />
          </EmptyMedia>
          <EmptyTitle>The full log isn&apos;t available yet</EmptyTitle>
          <EmptyDescription>
            Every action is being recorded, but searching the whole log isn&apos;t connected yet. Meanwhile, each order&apos;s page shows
            its own history, and the overview shows the latest activity.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  )
}
