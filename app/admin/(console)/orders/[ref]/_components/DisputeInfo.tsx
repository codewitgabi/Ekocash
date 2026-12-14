import type { AdminOrder } from "@/lib/admin/ops-types"
import { OUTCOME_LABELS } from "@/lib/admin/refunds"
import { formatDateTime } from "@/lib/dates"

import { DetailRow, DetailRows } from "./DetailPanel"

type Props = { dispute: NonNullable<AdminOrder["dispute"]>; evidence: AdminOrder["evidence"] }

/** The order's dispute: what the customer said, the outcome, and the evidence on file. */
export function DisputeInfo({ dispute, evidence }: Props) {
  return (
    <div className="border-t pt-3">
      <h3 className="mb-2 text-sm font-medium">Dispute</h3>
      <DetailRows>
        <DetailRow label="Opened">
          {formatDateTime(dispute.at)} by {dispute.staffName}
        </DetailRow>
        <DetailRow label="Details">{dispute.reason}</DetailRow>
        <DetailRow label="Outcome">
          {dispute.outcome ? (
            <>
              {OUTCOME_LABELS[dispute.outcome.result]}
              <span className="block text-muted-foreground">
                {dispute.outcome.note} ({dispute.outcome.staffName}, {formatDateTime(dispute.outcome.at)})
              </span>
            </>
          ) : (
            <a href="/admin/refunds?tab=disputed" className="text-link underline-offset-4 hover:underline">
              Open: handle it in Refunds
            </a>
          )}
        </DetailRow>
        {evidence.length > 0 && (
          <DetailRow label="Evidence">
            <ul className="flex flex-col gap-1">
              {evidence.map((file) => (
                <li key={file.id}>
                  <a
                    href={`/admin/evidence/${file.id}`}
                    target="_blank"
                    rel="noopener"
                    className="[overflow-wrap:anywhere] text-link underline-offset-4 hover:underline"
                  >
                    {file.name}
                  </a>
                </li>
              ))}
            </ul>
          </DetailRow>
        )}
      </DetailRows>
    </div>
  )
}
