import { cn } from "@/lib/utils"

/**
 * Form-level error (rate limits, failed checks). Always rendered so screen
 * readers announce the text as soon as it appears.
 */
export function FormMessage({ id, children, className }: { id?: string; children?: React.ReactNode; className?: string }) {
  return (
    <p id={id} role="alert" aria-live="assertive" className={cn("text-sm text-destructive empty:hidden", className)}>
      {children}
    </p>
  )
}
