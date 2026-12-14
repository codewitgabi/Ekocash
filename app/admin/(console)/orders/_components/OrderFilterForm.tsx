"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { SearchIcon } from "lucide-react"

import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { METHOD_FILTERS, STATUS_FILTERS, filterQuery, hasFilters, parseOrderFilters, type OrderFilters } from "@/lib/admin/order-filters"

/**
 * Filters live in the URL, so they can be shared and bookmarked. Works as a
 * plain GET form; with JavaScript, defaults are left out of the URL.
 */
export function OrderFilterForm({ filters, operators }: { filters: OrderFilters; operators: { id: string; name: string }[] }) {
  const router = useRouter()

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = Object.fromEntries([...new FormData(event.currentTarget)].map(([k, v]) => [k, String(v)]))
    router.push(`/admin/orders${filterQuery(parseOrderFilters(values))}`)
  }

  return (
    <form
      method="get"
      action="/admin/orders"
      role="search"
      onSubmit={onSubmit}
      className="flex flex-col gap-3 rounded-lg border bg-card p-3"
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="q" className="sr-only">
          Search orders
        </Label>
        <InputGroup className="h-9">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            id="q"
            name="q"
            type="search"
            defaultValue={filters.q}
            placeholder="Ref, email, username or Flutterwave ID"
            autoComplete="off"
            spellCheck={false}
          />
        </InputGroup>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <FilterField label="Status" htmlFor="status">
          <NativeSelect id="status" name="status" defaultValue={filters.status} className="[&_select]:h-9">
            {STATUS_FILTERS.map((f) => (
              <NativeSelectOption key={f.value} value={f.value}>
                {f.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </FilterField>

        <FilterField label="Payment" htmlFor="method">
          <NativeSelect id="method" name="method" defaultValue={filters.method} className="[&_select]:h-9">
            {METHOD_FILTERS.map((f) => (
              <NativeSelectOption key={f.value} value={f.value}>
                {f.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </FilterField>

        {operators.length > 0 && (
          <FilterField label="Operator" htmlFor="operator">
            <NativeSelect id="operator" name="operator" defaultValue={filters.operator} className="[&_select]:h-9">
              <NativeSelectOption value="">Anyone</NativeSelectOption>
              {operators.map((o) => (
                <NativeSelectOption key={o.id} value={o.id}>
                  {o.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FilterField>
        )}

        <FilterField label="From" htmlFor="from">
          <Input id="from" name="from" type="date" defaultValue={filters.from} className="h-9 w-40" />
        </FilterField>
        <FilterField label="To" htmlFor="to">
          <Input id="to" name="to" type="date" defaultValue={filters.to} className="h-9 w-40" />
        </FilterField>

        <div className="flex gap-2">
          <Button type="submit" size="sm" className="h-9">
            Apply
          </Button>
          {hasFilters(filters) && (
            <Link href="/admin/orders" className={buttonVariants({ variant: "ghost", size: "sm", className: "h-9" })}>
              Clear
            </Link>
          )}
        </div>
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
