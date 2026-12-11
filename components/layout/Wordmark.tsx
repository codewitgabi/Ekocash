import Link from "next/link"

import { Logo } from "@/components/brand/Logo"
import { cn } from "@/lib/utils"

/** The Ekocash logo, linking home (or `href`). */
export function Wordmark({
  brandName,
  href = "/",
  tone,
  className,
}: {
  brandName: string
  href?: string
  /** "mono" for coloured backgrounds; see Logo. */
  tone?: "brand" | "mono"
  className?: string
}) {
  return (
    <Link
      href={href}
      className={cn("inline-flex h-11 items-center rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50", className)}
    >
      <Logo label={brandName} tone={tone} />
    </Link>
  )
}
