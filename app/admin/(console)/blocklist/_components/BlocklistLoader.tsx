import Link from "next/link"
import { ShieldOffIcon } from "lucide-react"

import { ConfirmActionDialog } from "@/components/admin/ConfirmActionDialog"
import { PageHeader } from "@/components/admin/PageHeader"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { BLOCK_FIELDS, getBlocklist, type BlockEntry } from "@/lib/admin/blocklist"
import { requireStaff } from "@/lib/admin/session"
import { formatDateTime } from "@/lib/dates"
import { formatLocalPhone, normalisePhone } from "@/lib/phone"

import { removeEntry } from "../actions"
import { AddEntryDialog } from "./AddEntryDialog"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ""
const fieldLabel = (field: BlockEntry["field"]) => BLOCK_FIELDS.find((f) => f.value === field)?.label ?? field
/** "0803 123 4567" → "+2348031234567" (or a Ghanaian 024… → +233…), so a search finds stored phones; null if it isn't a phone. */
const toStoredPhone = (q: string) => normalisePhone(q) ?? null
const shown = (entry: BlockEntry) => (entry.field === "phone" ? formatLocalPhone(entry.value) : entry.value)

/** Blocked and watched customer details. Admins only. */
export async function BlocklistLoader({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff(["admin"])
  const params = await searchParams
  const q = one(params.q).trim().toLowerCase().slice(0, 100)
  const field = BLOCK_FIELDS.some((f) => f.value === one(params.field)) ? one(params.field) : ""
  const kind = ["block", "watch"].includes(one(params.kind)) ? one(params.kind) : ""

  // The backend filters; a local phone number (0803… or 024…) is searched as typed and in its +234…/+233… form.
  const { entries, counts } = await getBlocklist({ q: toStoredPhone(q) ?? q, field, kind })
  const filtered = Boolean(q || field || kind)
  const blocked = counts.block
  const total = counts.block + counts.watch

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6">
      <PageHeader
        title="Blocklist"
        description={
          total
            ? `${blocked} blocked, ${total - blocked} watched. Blocked details can't order; watched ones are held for review.`
            : "Blocked details can't order; watched ones are held for review."
        }
        actions={<AddEntryDialog />}
      />

      {total > 0 && (
        <form method="get" action="/admin/blocklist" role="search" className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-3">
          <div className="flex min-w-48 flex-1 flex-col gap-1.5">
            <Label htmlFor="bl-q" className="text-xs text-muted-foreground">
              Search
            </Label>
            <Input id="bl-q" name="q" type="search" defaultValue={q} placeholder="Value or reason" className="h-9" autoComplete="off" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bl-field" className="text-xs text-muted-foreground">
              Type
            </Label>
            <NativeSelect id="bl-field" name="field" defaultValue={field} className="[&_select]:h-9">
              <NativeSelectOption value="">Any type</NativeSelectOption>
              {BLOCK_FIELDS.map((f) => (
                <NativeSelectOption key={f.value} value={f.value}>
                  {f.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bl-kind" className="text-xs text-muted-foreground">
              List
            </Label>
            <NativeSelect id="bl-kind" name="kind" defaultValue={kind} className="[&_select]:h-9">
              <NativeSelectOption value="">Blocked and watched</NativeSelectOption>
              <NativeSelectOption value="block">Blocked</NativeSelectOption>
              <NativeSelectOption value="watch">Watched</NativeSelectOption>
            </NativeSelect>
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm" className="h-9">
              Apply
            </Button>
            {filtered && (
              <Link href="/admin/blocklist" className={buttonVariants({ variant: "ghost", size: "sm", className: "h-9" })}>
                Clear
              </Link>
            )}
          </div>
        </form>
      )}

      {entries.length > 0 ? (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>List</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Added</TableHead>
                <TableHead>
                  <span className="sr-only">Remove</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="text-muted-foreground">{fieldLabel(entry.field)}</TableCell>
                  <TableCell className="max-w-64 data [overflow-wrap:anywhere] whitespace-normal">{shown(entry)}</TableCell>
                  <TableCell>
                    <Badge variant={entry.kind === "block" ? "destructive" : "secondary"}>
                      {entry.kind === "block" ? "Blocked" : "Watched"}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-80 min-w-48 whitespace-normal text-muted-foreground">{entry.reason}</TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {formatDateTime(entry.at)}
                    <span className="block text-xs">by {entry.staffName}</span>
                  </TableCell>
                  <TableCell className="text-right">
                    <ConfirmActionDialog
                      trigger="Remove"
                      triggerVariant="outline"
                      title={`Remove ${shown(entry)}?`}
                      description={
                        entry.kind === "block"
                          ? "Orders with this detail will go through again. Orders already held stay in Risk review."
                          : "Orders with this detail won't be held for review any more. Orders already held stay in Risk review."
                      }
                      confirm="Remove"
                      success="Removed from the list"
                      action={removeEntry.bind(null, entry.id)}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <Empty className="rounded-lg border py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ShieldOffIcon />
            </EmptyMedia>
            <EmptyTitle>{filtered ? "Nothing matches" : "Nobody's blocked or watched"}</EmptyTitle>
            <EmptyDescription>
              {filtered ? <Link href="/admin/blocklist">Clear the search</Link> : "Add details here, or from an order in Risk review."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </div>
  )
}
