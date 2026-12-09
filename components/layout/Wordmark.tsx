import Link from "next/link"

import { cn } from "@/lib/utils"

/** Brand mark (a game-cash ticket) + wordmark, linking home (or `href`). */
export function Wordmark({ brandName, href = "/", className }: { brandName: string; href?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex h-11 items-center gap-2 rounded-lg text-lg font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        className
      )}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8 text-primary">
        <path
          fill="currentColor"
          d="M7 5h18a4 4 0 0 1 4 4v4a3 3 0 0 0 0 6v4a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-4a3 3 0 0 0 0-6V9a4 4 0 0 1 4-4Z"
        />
        <path
          stroke="currentColor"
          className="text-primary-edge"
          strokeWidth="2"
          strokeDasharray="2 2.5"
          d="M20 8v16"
        />
        <circle cx="12.5" cy="16" r="3.5" className="fill-primary-foreground/85" />
      </svg>
      <span>{brandName}</span>
    </Link>
  )
}
