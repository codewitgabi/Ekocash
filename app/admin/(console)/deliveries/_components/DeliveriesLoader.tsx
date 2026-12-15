import Link from "next/link"
import { redirect } from "next/navigation"

import { PageHeader } from "@/components/admin/PageHeader"
import { buttonVariants } from "@/components/ui/button"
import { getDeliveries, getDeliveryControl } from "@/lib/admin/delivery"
import { parseDeliveryTab } from "@/lib/admin/delivery-types"
import { requireStaff } from "@/lib/admin/session"
import { cn } from "@/lib/utils"

import { GameSignInBanner } from "../../_components/GameSignInBanner"
import { AutoRefresh } from "./AutoRefresh"
import { deliveriesHref, parsePage } from "./deliveries-href"
import { DeliveriesEmpty } from "./DeliveriesEmpty"
import { DeliveriesPager } from "./DeliveriesPager"
import { DeliveryList } from "./DeliveryList"
import { DeliveryStatusHeader } from "./DeliveryStatusHeader"
import { DeliveryTabs } from "./DeliveryTabs"
import { NotificationsButton } from "./NotificationsButton"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

/** The delivery system's state and controls, then one tab of deliveries. Admins only. */
export async function DeliveriesLoader({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff(["admin"])
  const params = await searchParams
  const tab = parseDeliveryTab(params.tab)
  const [control, list] = await Promise.all([getDeliveryControl(), getDeliveries(tab, parsePage(params.page))])
  const pageCount = Math.max(1, Math.ceil(list.total / list.pageSize))
  // Deciding on rows, or a refresh, can shrink the list under an admin on a later page: go to the last page that has rows.
  if (list.items.length === 0 && list.page > pageCount) redirect(deliveriesHref(tab, pageCount))

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6">
      <AutoRefresh />
      <PageHeader
        title="Deliveries"
        description="Every paid order is sent automatically. Decide on the ones the game didn't confirm, and on the ones that couldn't be sent."
        actions={
          <>
            <Link href="/admin/deliveries/popups" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
              Pop-ups
            </Link>
            <NotificationsButton />
          </>
        }
      />
      <GameSignInBanner session={control.gameSession} />
      <DeliveryStatusHeader control={control} />
      <DeliveryTabs current={tab} counts={list.counts} />
      {list.items.length > 0 ? (
        <>
          <DeliveryList key={tab} tab={tab} rows={list.items} />
          <DeliveriesPager page={list.page} pageCount={pageCount} href={(page) => deliveriesHref(tab, page)} />
        </>
      ) : (
        <DeliveriesEmpty tab={tab} />
      )}
    </div>
  )
}
