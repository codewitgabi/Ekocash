/** Page title (and optional intro line) for the account pages. */
export function AccountHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8">
      <h1 className="font-heading text-[2.5rem] leading-[1.05] font-normal tracking-[-0.02em] sm:text-5xl">{title}</h1>
      {children && <p className="mt-3 text-lg text-pretty text-muted-foreground">{children}</p>}
    </div>
  )
}
