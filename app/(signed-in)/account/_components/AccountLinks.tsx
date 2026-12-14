import Link from "next/link"
import { ReceiptTextIcon, UserRoundIcon, AtSignIcon, type LucideIcon } from "lucide-react"

/** Cards linking to orders, saved usernames and profile. */
export function AccountLinks({ orderCount, usernameCount }: { orderCount: number; usernameCount: number }) {
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`

  return (
    <nav aria-label="Account sections" className="grid gap-3 sm:grid-cols-3">
      <LinkCard
        href="/account/orders"
        icon={ReceiptTextIcon}
        title="Orders"
        hint={orderCount ? plural(orderCount, "order") : "No orders yet"}
      />
      <LinkCard
        href="/account/usernames"
        icon={AtSignIcon}
        title="Saved usernames"
        hint={usernameCount ? plural(usernameCount, "username") : "None saved yet"}
      />
      <LinkCard href="/account/profile" icon={UserRoundIcon} title="Profile" hint="Phone, emails and your data" />
    </nav>
  )
}

function LinkCard({ href, icon: Icon, title, hint }: { href: string; icon: LucideIcon; title: string; hint: string }) {
  return (
    <Link
      href={href}
      className="flex flex-col gap-3 rounded-3xl border px-6 py-5 transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Icon aria-hidden="true" className="size-5 text-brand" />
      <span className="flex flex-col">
        <span className="font-medium">{title}</span>
        <span className="text-sm text-muted-foreground">{hint}</span>
      </span>
    </Link>
  )
}
