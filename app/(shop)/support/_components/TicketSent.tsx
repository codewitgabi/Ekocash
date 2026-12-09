import { MailCheckIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

/** Shown after sending: the ticket number and what happens next. */
export function TicketSent({ ticketId, onSendAnother }: { ticketId: string; onSendAnother: () => void }) {
  return (
    <div role="status" className="flex flex-col items-start gap-4 rounded-3xl bg-muted px-6 py-8">
      <span className="flex size-12 items-center justify-center rounded-full bg-success-soft">
        <MailCheckIcon aria-hidden="true" className="size-6 text-success" />
      </span>
      <h2 className="font-heading text-3xl tracking-tight">Message sent</h2>
      <p className="text-pretty text-muted-foreground">
        Your ticket number is <span className="data text-foreground">{ticketId}</span>. We&apos;ll reply by email; quote the
        ticket number if you write again.
      </p>
      <Button variant="outline" onClick={onSendAnother} className="h-11 rounded-full px-5">
        Send another message
      </Button>
    </div>
  )
}
