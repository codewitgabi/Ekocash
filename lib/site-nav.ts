export type NavLink = { href: string; label: string }

export const MAIN_NAV: NavLink[] = [
  { href: "/packages", label: "Packages" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/track", label: "Track order" },
  { href: "/support", label: "Support" },
]

export const FOOTER_NAV: { title: string; links: NavLink[] }[] = [
  {
    title: "Product",
    links: [
      { href: "/packages", label: "Packages" },
      { href: "/how-it-works", label: "How it works" },
      { href: "/track", label: "Track order" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/faq", label: "FAQ" },
      { href: "/support", label: "Support" },
      { href: "/legal/refunds", label: "Refund policy" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/legal/terms", label: "Terms" },
      { href: "/legal/privacy", label: "Privacy" },
      { href: "/legal/disclaimer", label: "Disclaimer" },
    ],
  },
]

/** The few links kept in the compact footer on signed-in pages. */
export const COMPACT_FOOTER_NAV: NavLink[] = [
  { href: "/support", label: "Support" },
  { href: "/legal/refunds", label: "Refund policy" },
  { href: "/legal/terms", label: "Terms" },
  { href: "/legal/privacy", label: "Privacy" },
]
