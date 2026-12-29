import { requireBuyer } from "@/lib/auth/customer"
import { listMyOrders } from "@/lib/customer-orders"
import { getPackage } from "@/lib/packages"

import { AccountHeading } from "./AccountHeading"
import { AccountLinks } from "./AccountLinks"
import { ActiveOrders } from "./ActiveOrders"
import { BuyAgain } from "./BuyAgain"

/** Greeting, orders still in progress, buy-again and links to the rest. */
export async function OverviewPanel() {
  const { email, profile, session } = await requireBuyer("/account")
  const [active, latest] = await Promise.all([listMyOrders(session, "active"), listMyOrders(session, "all")])
  const lastPackage = latest.orders[0] ? await getPackage(latest.orders[0].packageId) : null

  return (
    <div className="flex flex-col gap-10">
      <AccountHeading title="Welcome back">
        Signed in as <span className="text-foreground">{email}</span>
      </AccountHeading>
      <ActiveOrders orders={active.orders} total={active.total} />
      {lastPackage?.available && <BuyAgain pkg={lastPackage} country={profile.country} />}
      <AccountLinks orderCount={latest.total} usernameCount={profile.usernames.length} />
    </div>
  )
}
