import { ArrowDownIcon, ArrowUpIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatKobo, formatUnits } from "@/lib/money"
import { koboPerThousand, type StoredPackage } from "@/lib/packages"

import { movePackageAction } from "../actions"
import { PackageDialog } from "./PackageDialog"

const TAG_LABELS = { popular: "Popular", "best-value": "Best value" } as const

/** Packages in shop order, with move, edit and add. */
export function PackagesSection({ packages }: { packages: StoredPackage[] }) {
  return (
    <section aria-labelledby="packages-heading" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="packages-heading" className="text-sm font-semibold">
            Packages
          </h2>
          <p className="text-sm text-muted-foreground">Shown in this order. Price changes apply to new orders only.</p>
        </div>
        <PackageDialog pkg={null} />
      </div>

      <div className="overflow-x-auto rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-20">
                <span className="sr-only">Order</span>
              </TableHead>
              <TableHead>Package</TableHead>
              <TableHead className="text-right">Game Naira</TableHead>
              <TableHead className="text-right">Price</TableHead>
              <TableHead className="text-right">Per 1,000</TableHead>
              <TableHead>
                <span className="sr-only">Edit</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {packages.map((pkg, i) => (
              <TableRow key={pkg.id} className={pkg.active ? undefined : "text-muted-foreground"}>
                <TableCell>
                  <div className="flex gap-1">
                    <form action={movePackageAction.bind(null, pkg.id, "up")}>
                      <Button type="submit" variant="ghost" size="icon-sm" disabled={i === 0} aria-label={`Move ${pkg.name} up`}>
                        <ArrowUpIcon />
                      </Button>
                    </form>
                    <form action={movePackageAction.bind(null, pkg.id, "down")}>
                      <Button
                        type="submit"
                        variant="ghost"
                        size="icon-sm"
                        disabled={i === packages.length - 1}
                        aria-label={`Move ${pkg.name} down`}
                      >
                        <ArrowDownIcon />
                      </Button>
                    </form>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{pkg.name}</span>
                    {pkg.tag && <Badge variant="secondary">{TAG_LABELS[pkg.tag]}</Badge>}
                    {!pkg.active && <Badge variant="outline">Hidden</Badge>}
                  </div>
                </TableCell>
                <TableCell className="data text-right">{formatUnits(pkg.units)}</TableCell>
                <TableCell className="data text-right">{formatKobo(pkg.priceKobo)}</TableCell>
                <TableCell className="data text-right text-muted-foreground">{formatKobo(koboPerThousand(pkg))}</TableCell>
                <TableCell className="text-right">
                  <PackageDialog pkg={pkg} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  )
}
