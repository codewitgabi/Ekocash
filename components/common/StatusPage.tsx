import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * Centred message page: icon, title, a line or two, then actions.
 * Shared by 404, error, closed and maintenance pages.
 */
export function StatusPage({
  icon: Icon,
  title,
  children,
  actions,
  className,
}: {
  icon: LucideIcon
  title: string
  children: React.ReactNode
  actions?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("mx-auto flex w-full max-w-lg flex-col items-center px-5 py-20 text-center sm:py-28", className)}>
      <span className="flex size-14 items-center justify-center rounded-full bg-muted">
        <Icon aria-hidden="true" className="size-7 text-brand" />
      </span>
      <h1 className="mt-6 font-heading text-[2.5rem] leading-[1.05] font-normal tracking-[-0.02em] text-balance sm:text-5xl">
        {title}
      </h1>
      <div className="mt-4 flex flex-col gap-3 text-lg text-pretty text-muted-foreground">{children}</div>
      {actions && <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">{actions}</div>}
    </div>
  )
}
