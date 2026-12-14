"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"

import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select"
import { AUDIT_AREAS, auditQuery, parseAuditFilters, type AuditFilters } from "@/lib/admin/audit-filters"

type Props = { filters: AuditFilters; actors: { id: string; name: string }[]; actions: string[] }

/** Filters live in the URL. Works as a plain GET form; with JavaScript, defaults are left out of the URL. */
export function AuditFilterForm({ filters, actors, actions }: Props) {
  const router = useRouter()
  const filtered = auditQuery({ ...filters, page: 1 }) !== ""

  return (
    <form
      method="get"
      action="/admin/audit"
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        const values = Object.fromEntries([...new FormData(event.currentTarget)].map(([k, v]) => [k, String(v)]))
        router.push(`/admin/audit${auditQuery(parseAuditFilters(values))}`)
      }}
      className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-3"
    >
      <FilterField label="Who" htmlFor="audit-actor">
        <NativeSelect id="audit-actor" name="actor" defaultValue={filters.actor} className="[&_select]:h-9">
          <NativeSelectOption value="">Anyone</NativeSelectOption>
          <NativeSelectOption value="system">System</NativeSelectOption>
          {actors.map((a) => (
            <NativeSelectOption key={a.id} value={a.id}>
              {a.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </FilterField>

      <FilterField label="What" htmlFor="audit-action">
        <NativeSelect id="audit-action" name="action" defaultValue={filters.action} className="[&_select]:h-9">
          <NativeSelectOption value="">Any action</NativeSelectOption>
          <NativeSelectOptGroup label="Areas">
            {AUDIT_AREAS.map((area) => (
              <NativeSelectOption key={area.value} value={area.value}>
                {area.label}
              </NativeSelectOption>
            ))}
          </NativeSelectOptGroup>
          {actions.length > 0 && (
            <NativeSelectOptGroup label="Exact action">
              {actions.map((action) => (
                <NativeSelectOption key={action} value={action}>
                  {action}
                </NativeSelectOption>
              ))}
            </NativeSelectOptGroup>
          )}
        </NativeSelect>
      </FilterField>

      <FilterField label="Order" htmlFor="audit-order">
        <Input
          id="audit-order"
          name="order"
          defaultValue={filters.order}
          placeholder="EK-…"
          autoComplete="off"
          spellCheck={false}
          className="h-9 w-36 data"
        />
      </FilterField>
      <FilterField label="From" htmlFor="audit-from">
        <Input id="audit-from" name="from" type="date" defaultValue={filters.from} className="h-9 w-40" />
      </FilterField>
      <FilterField label="To" htmlFor="audit-to">
        <Input id="audit-to" name="to" type="date" defaultValue={filters.to} className="h-9 w-40" />
      </FilterField>

      <div className="flex gap-2">
        <Button type="submit" size="sm" className="h-9">
          Apply
        </Button>
        {filtered && (
          <Link href="/admin/audit" className={buttonVariants({ variant: "ghost", size: "sm", className: "h-9" })}>
            Clear
          </Link>
        )}
      </div>
    </form>
  )
}

function FilterField({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={htmlFor} className="text-xs text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  )
}
