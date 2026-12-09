import { cva } from "class-variance-authority"

import { cn } from "@/lib/utils"

const headingVariants = cva("flex flex-col gap-4", {
  variants: {
    align: {
      center: "mx-auto max-w-2xl items-center text-center",
      start: "items-start text-left",
    },
  },
  defaultVariants: { align: "center" },
})

/**
 * Large serif section title. Wrap the accent words in <em> to get the
 * italic Terracotta-link colour, e.g. <>Three steps. <em>That's it.</em></>.
 */
export function SectionHeading({
  id,
  title,
  children,
  align,
  className,
}: {
  id?: string
  title: React.ReactNode
  children?: React.ReactNode
  align?: "center" | "start"
  className?: string
}) {
  return (
    <div className={cn(headingVariants({ align }), className)}>
      <h2
        id={id}
        className="font-heading text-4xl leading-[1.05] font-normal tracking-[-0.02em] text-balance sm:text-5xl lg:text-6xl [&_em]:text-link [&_em]:italic"
      >
        {title}
      </h2>
      {children ? (
        <p className="max-w-xl text-lg text-pretty text-muted-foreground">{children}</p>
      ) : null}
    </div>
  )
}
