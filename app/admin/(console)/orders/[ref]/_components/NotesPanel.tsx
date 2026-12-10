import { formatDateTime } from "@/lib/dates"
import type { OrderNote } from "@/lib/admin/ops-types"

import { DetailPanel } from "./DetailPanel"
import { NoteForm } from "./NoteForm"

/** Staff-only notes. Customers never see these. */
export function NotesPanel({ orderRef, notes, canAdd }: { orderRef: string; notes: OrderNote[]; canAdd: boolean }) {
  return (
    <DetailPanel title="Internal notes">
      {notes.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {notes.map((note) => (
            <li key={note.id} className="text-sm">
              <p className="text-xs text-muted-foreground">
                <span className="font-medium text-foreground">{note.staffName}</span> · {formatDateTime(note.at)}
              </p>
              <p className="mt-1 whitespace-pre-line">{note.text}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No notes yet. Only staff can see notes.</p>
      )}
      {canAdd && <NoteForm orderRef={orderRef} />}
    </DetailPanel>
  )
}
