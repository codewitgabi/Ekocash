import Link from "next/link"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export type LinkTab = {
  href: string
  label: string
  count: number
  active: boolean
  /** Its items wait for someone, so a count above 0 stands out. */
  urgent?: boolean
}

/** Tabs as links: each tab is its own page of results from the server. */
export function LinkTabs({ label, tabs }: { label: string; tabs: LinkTab[] }) {
  return (
    <nav aria-label={label} className="max-w-full overflow-x-auto">
      <div className="inline-flex w-fit items-center gap-0.5 rounded-lg bg-muted p-[3px] text-muted-foreground">
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={tab.active ? "page" : undefined}
            className={cn(
              "inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-sm font-medium whitespace-nowrap text-foreground/60 transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
              tab.active && "bg-background text-foreground shadow-sm dark:bg-input/30"
            )}
          >
            {tab.label}
            <Badge variant={tab.urgent && tab.count > 0 ? "default" : "secondary"} className="data">
              {tab.count}
            </Badge>
          </Link>
        ))}
      </div>
    </nav>
  )
}
