import Link from "next/link"
import { ChevronRightIcon, MailIcon } from "lucide-react"

const LINKS = [
  { href: "/track", label: "Track an order" },
  { href: "/legal/refunds", label: "Refund policy" },
  { href: "/faq", label: "FAQ" },
]

/** Shortcuts that often answer the question faster, and the email address. */
export function QuickLinks({ supportEmail }: { supportEmail: string }) {
  return (
    <aside aria-label="Quick links" className="flex flex-col gap-6">
      <nav aria-label="Help" className="rounded-3xl border">
        <ul className="divide-y">
          {LINKS.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                className="flex min-h-14 items-center justify-between px-5 font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {label}
                <ChevronRightIcon aria-hidden="true" className="size-5 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <p className="flex items-start gap-3 text-sm text-muted-foreground">
        <MailIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <span>
          Prefer email? Write to{" "}
          <a href={`mailto:${supportEmail}`} className="text-link underline underline-offset-4">
            {supportEmail}
          </a>
          .
        </span>
      </p>
    </aside>
  )
}
