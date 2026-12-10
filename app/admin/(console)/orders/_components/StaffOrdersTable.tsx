import Link from "next/link"

import { StatusChip } from "@/components/order/StatusChip"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { AdminOrderListItem } from "@/lib/admin/orders"
import { formatDateTime } from "@/lib/dates"
import { formatKobo, formatUnits } from "@/lib/money"

/** Dense order table. Scrolls sideways on small screens. Emails come masked for operators. */
export function StaffOrdersTable({ orders }: { orders: AdminOrderListItem[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Ref</TableHead>
            <TableHead>Created</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Username</TableHead>
            <TableHead className="text-right">Units</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Operator</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((order) => (
            <TableRow key={order.ref}>
              <TableCell>
                <Link href={`/admin/orders/${order.ref}`} className="data font-medium text-link underline-offset-4 hover:underline">
                  {order.ref}
                </Link>
              </TableCell>
              <TableCell className="whitespace-nowrap text-muted-foreground">{formatDateTime(order.createdAt)}</TableCell>
              <TableCell className="max-w-56 truncate">{order.email}</TableCell>
              <TableCell className="data">{order.username}</TableCell>
              <TableCell className="data text-right">{formatUnits(order.units)}</TableCell>
              <TableCell className="data text-right">{formatKobo(order.totalKobo)}</TableCell>
              <TableCell>
                <StatusChip status={order.status} className="h-6" />
              </TableCell>
              <TableCell className="text-muted-foreground">{order.operator ?? "—"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
