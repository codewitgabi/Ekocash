import { Loader2Icon } from "lucide-react"

/** Spinner + "Confirming your payment…". */
export function ConfirmingPayment() {
  return (
    <div role="status" className="flex flex-col items-center gap-5 py-10 text-center">
      <Loader2Icon aria-hidden="true" className="size-10 animate-spin text-primary motion-reduce:animate-none" />
      <h1 className="font-heading text-4xl tracking-tight">Confirming your payment…</h1>
      <p className="max-w-sm text-muted-foreground">This usually takes a few seconds. Please keep this page open.</p>
    </div>
  )
}
