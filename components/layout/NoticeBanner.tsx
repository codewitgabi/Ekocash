import { cva } from "class-variance-authority"
import { InfoIcon, TriangleAlertIcon } from "lucide-react"

const bannerVariants = cva("flex min-h-9 items-center justify-center gap-2 px-4 py-2 text-center text-sm font-medium", {
  variants: {
    tone: {
      info: "bg-secondary text-secondary-foreground",
      warning: "bg-warning-soft text-warning",
    },
  },
})

/** A one-line message above the header: an admin's notice, or the delivery status. */
export function NoticeBanner({ message, tone = "info" }: { message: string | null; tone?: "info" | "warning" }) {
  if (!message) return null
  const Icon = tone === "warning" ? TriangleAlertIcon : InfoIcon

  return (
    <div role="status" className={bannerVariants({ tone })}>
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      {message}
    </div>
  )
}
