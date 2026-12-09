import { requireBuyer } from "@/lib/auth/customer"
import { isFinal } from "@/lib/order-types"
import { ordersFor, toPublicOrder } from "@/lib/orders"
import { getPackage } from "@/lib/packages"

import { AccountHeading } from "./AccountHeading"
import { AccountLinks } from "./AccountLinks"
import { ActiveOrders } from "./ActiveOrders"
import { BuyAgain } from "./BuyAgain"

/** Greeting, orders still in progress, buy-again and links to the rest. */
export async function OverviewPanel() {
  const { email, profile } = await requireBuyer("/account")
  const orders = ordersFor(email)
  const active = orders.filter((o) => !isFinal(o.status)).map(toPublicOrder)
  const lastPackage = orders[0] ? await getPackage(orders[0].packageId) : null

  return (
    <div className="flex flex-col gap-10">
      <AccountHeading title="Welcome back">
        Signed in as <span className="text-foreground">{email}</span>
      </AccountHeading>
      <ActiveOrders orders={active} />
      {lastPackage?.available && <BuyAgain pkg={lastPackage} />}
      <AccountLinks orderCount={orders.length} usernameCount={profile.usernames.length} />
    </div>
  )
}
