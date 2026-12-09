import Link from "next/link"

/** "Something wrong? Contact support with ref …", prefilling the support page. */
export function HelpFooter({ orderRef, supportEmail }: { orderRef: string; supportEmail: string }) {
  return (
    <p className="text-sm text-muted-foreground">
      Something wrong?{" "}
      <Link href={`/support?ref=${encodeURIComponent(orderRef)}`} className="text-link underline underline-offset-4">
        Contact support
      </Link>{" "}
      with ref <span className="data text-foreground">{orderRef}</span>, or email {supportEmail}.
    </p>
  )
}
