import type { ShopClosure } from "@/lib/settings"

import { CloseShopDialog } from "./CloseShopDialog"
import { ReopenShopButton } from "./ReopenShopButton"

/** Open or closed right now, with the switch (admins only reach this page). */
export function ShopStatusCard({ closure, hoursLabel }: { closure: ShopClosure | null; hoursLabel: string }) {
  return (
    <section aria-labelledby="shop-status-heading" className="flex flex-col gap-4 rounded-lg border bg-card p-4">
      <div>
        <h2 id="shop-status-heading" className="text-sm font-semibold">
          Shop status
        </h2>
        <p className="mt-3 flex items-center gap-2 text-lg font-semibold">
          <span aria-hidden="true" className={closure ? "size-2.5 rounded-full bg-warning" : "size-2.5 rounded-full bg-success"} />
          {closure ? "Closed" : "Open"}
        </p>
        <p className="mt-1 text-sm text-pretty text-muted-foreground">
          {closure
            ? `${closure.reopensLabel ? `Back ${closure.reopensLabel}.` : "Closed for now."} ${closure.ordering === "block" ? "New orders are stopped." : "Orders are taken and delivered when you reopen."}`
            : `Taking orders. Delivery hours: ${hoursLabel}.`}
        </p>
      </div>
      <div className="flex flex-col sm:items-start">{closure ? <ReopenShopButton /> : <CloseShopDialog />}</div>
    </section>
  )
}
