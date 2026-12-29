import Link from "next/link"

import { Price } from "@/components/order/Price"
import { StatusChip } from "@/components/order/StatusChip"
import { Units } from "@/components/order/Units"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDate } from "@/lib/dates"
import type { PublicOrder } from "@/lib/order-types"

/** Desktop list: one row per order, the ref links to its status page. */
export function OrdersTable({ orders, className }: { orders: PublicOrder[]; className?: string }) {
  return (
    <Table className={className}>
      <TableHeader>
        <TableRow>
          <TableHead>Order</TableHead>
          <TableHead>Date</TableHead>
          <TableHead>Package</TableHead>
          <TableHead>Username</TableHead>
          <TableHead className="text-right">Amount</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((order) => (
          <TableRow key={order.ref} className="h-14">
            <TableCell>
              <Link href={`/orders/${order.ref}`} className="data text-link underline underline-offset-4">
                {order.ref}
              </Link>
            </TableCell>
            <TableCell className="text-muted-foreground">{formatDate(order.createdAt)}</TableCell>
            <TableCell>
              {order.packageName} · <Units value={order.units} />
            </TableCell>
            <TableCell className="max-w-40 truncate data">{order.username}</TableCell>
            <TableCell className="text-right">
              <Price amount={order.paidKobo ?? order.totalKobo} currency={order.currency} />
            </TableCell>
            <TableCell>
              <StatusChip status={order.status} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
