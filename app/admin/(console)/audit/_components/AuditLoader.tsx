import Link from "next/link"
import { ChevronLeftIcon, ChevronRightIcon, ScrollTextIcon } from "lucide-react"

import { PageHeader } from "@/components/admin/PageHeader"
import { buttonVariants } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { auditActions, auditActors, searchAudit } from "@/lib/admin/audit"
import { AUDIT_PAGE_SIZE, auditQuery, parseAuditFilters } from "@/lib/admin/audit-filters"
import { requireStaff } from "@/lib/admin/session"
import { lagosDayStart } from "@/lib/dates"

import { AuditFilterForm } from "./AuditFilterForm"
import { AuditTable } from "./AuditTable"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const DAY_MS = 24 * 60 * 60_000

/** Read-only log of every staff and system action. Admins only. */
export async function AuditLoader({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff(["admin"])
  const filters = parseAuditFilters(await searchParams)
  const matches = searchAudit({
    actor: filters.actor,
    action: filters.action,
    orderRef: filters.order,
    from: filters.from ? lagosDayStart(filters.from) : null,
    to: filters.to ? lagosDayStart(filters.to) + DAY_MS : null,
  })
  const pageCount = Math.max(1, Math.ceil(matches.length / AUDIT_PAGE_SIZE))
  const page = Math.min(filters.page, pageCount)
  const entries = matches.slice((page - 1) * AUDIT_PAGE_SIZE, page * AUDIT_PAGE_SIZE)
  const filtered = auditQuery({ ...filters, page: 1 }) !== ""
  const step = buttonVariants({ variant: "outline", size: "sm" })

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6">
      <PageHeader
        title="Audit log"
        description={`${matches.length} ${matches.length === 1 ? "entry" : "entries"}${filtered ? " match" : ""}. Read-only: entries can't be changed or removed.`}
      />

      <AuditFilterForm key={auditQuery({ ...filters, page: 1 })} filters={filters} actors={auditActors()} actions={auditActions()} />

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
