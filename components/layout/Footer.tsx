import Link from "next/link"

import { Wordmark } from "@/components/layout/Wordmark"
import { FOOTER_NAV } from "@/lib/site-nav"
import type { SiteSettings } from "@/lib/settings"

/** Site footer: link columns, business line and the independence disclaimer. */
export function Footer({ settings }: { settings: SiteSettings }) {
  return (
    <footer className="px-2 pb-2 sm:px-3 sm:pb-3">
      <div className="rounded-[28px] bg-brand text-brand-foreground">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-14 sm:px-8 lg:grid-cols-[1.2fr_2fr]">
          <div className="flex flex-col gap-4">
            <Wordmark brandName={settings.brandName} tone="mono" />
            <p className="max-w-xs text-sm text-brand-foreground/80">
              Game Naira delivered to your in-game username by real people, during{" "}
              {settings.hoursLabel}.
            </p>
            <a
              href={`mailto:${settings.supportEmail}`}
              className="w-fit text-sm font-medium underline underline-offset-4"
            >
              {settings.supportEmail}
            </a>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {FOOTER_NAV.map((group) => (
              <nav key={group.title} aria-label={group.title}>
                <h2 className="text-sm font-semibold">{group.title}</h2>
                <ul className="mt-3 flex flex-col">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="inline-flex min-h-11 items-center text-sm text-brand-foreground/80 hover:text-brand-foreground hover:underline hover:underline-offset-4"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mx-auto flex max-w-6xl flex-col gap-3 border-t border-brand-foreground/15 px-6 py-8 text-xs leading-relaxed text-brand-foreground/80 sm:px-8">
          <p className="text-sm font-medium text-brand-foreground">
            Independent service. Not affiliated with, endorsed by or operated by Lagos Life or
            Vatar Inc.
          </p>
          <p>
            {settings.brandName} is operated by {settings.registeredName}, RC {settings.cacNo}.
            18+ only. Payments secured by Flutterwave.
          </p>
        </div>
      </div>
    </footer>
  )
}
