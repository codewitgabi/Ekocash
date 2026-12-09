import { Suspense } from "react"
import type { Metadata } from "next"

import { getSiteSettings } from "@/lib/settings"

import { ConfirmingPayment } from "./_components/ConfirmingPayment"
import { ReturnPanel } from "./_components/ReturnPanel"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `Confirming payment · ${brandName}` }
}

/**
 * Where Flutterwave sends people after paying. The status, tx_ref and
 * transaction_id in the URL are ignored: only the server's check counts.
 */
export default function ReturnPage({ params }: { params: Promise<{ ref: string }> }) {
  return (
    <Suspense fallback={<ConfirmingPayment />}>
      <ReturnPanel params={params} />
    </Suspense>
  )
}
