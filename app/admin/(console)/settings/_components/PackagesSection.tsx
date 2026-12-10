import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatKobo, formatUnits } from "@/lib/money"
import { koboPerThousand, type StoredPackage } from "@/lib/packages"

import { MoveButtons } from "./MoveButtons"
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
                  <MoveButtons id={pkg.id} name={pkg.name} first={i === 0} last={i === packages.length - 1} />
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
