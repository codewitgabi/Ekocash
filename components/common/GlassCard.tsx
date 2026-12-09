import { cn } from "@/lib/utils"

/**
 * Liquid-glass surface. Only use it over colour or texture (hero, nav,
 * floating order cards); it falls back to a solid card when blur isn't
 * supported or the user prefers reduced transparency.
 */
export function GlassCard({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("glass rounded-3xl", className)} {...props} />
}
