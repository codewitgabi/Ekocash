import type { DeliveryResolution } from "@/lib/admin/delivery-types"
import { formatDateTime } from "@/lib/dates"

import { DetailRow, DetailRows } from "./DetailPanel"
import { ProofImage } from "./ProofImage"

/** An admin's decision on whether a delivery arrived (or, on older orders, the hand delivery record). */
export function ResolutionInfo({ resolution }: { resolution: DeliveryResolution }) {
  return (
    <div className="border-t pt-3">
      <h3 className="mb-2 text-sm font-medium">Decision</h3>
      <DetailRows>
        <DetailRow label="Result">{resolution.result === "sent" ? "It was sent" : "It wasn't sent"}</DetailRow>
        <DetailRow label="By">
          {resolution.staffName}, {formatDateTime(resolution.at)}
        </DetailRow>
        {resolution.txRef && (
          <DetailRow label="Transaction ref">
            <span className="data">{resolution.txRef}</span>
          </DetailRow>
        )}
        {resolution.note && <DetailRow label="Note">{resolution.note}</DetailRow>}
        {resolution.proofImageId && (
          <DetailRow label="Screenshot">
            <ProofImage id={resolution.proofImageId} />
          </DetailRow>
        )}
      </DetailRows>
    </div>
  )
}
