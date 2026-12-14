"use client"

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { formatUnits } from "@/lib/money"

import { DeliveryDetailView } from "./DeliveryDetailView"
import type { DeliveryDetailState } from "./useDeliveryDetail"

/** Side drawer with one delivery's history. */
export function DeliverySheet({ detail: state }: { detail: DeliveryDetailState }) {
  const { ref, isOpen, detail, failed, close, reload } = state
  return (
    <Sheet open={isOpen} onOpenChange={(next) => !next && close()}>
      <SheetContent className="overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
        <SheetHeader className="pr-12">
          <SheetTitle className="data">{ref}</SheetTitle>
          <SheetDescription>
            {detail ? (
              <>
                <span className="data">@{detail.username}</span> · <span className="data">{formatUnits(detail.units)}</span>
              </>
            ) : (
              "Delivery history"
            )}
          </SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-6">
          {detail ? (
            <DeliveryDetailView detail={detail} onResolved={reload} />
          ) : failed ? (
            <p role="alert" className="text-sm text-destructive">
              This order couldn&apos;t be loaded. Close the drawer and try again in a moment.
            </p>
          ) : (
            <div aria-hidden="true" className="flex flex-col gap-3">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
