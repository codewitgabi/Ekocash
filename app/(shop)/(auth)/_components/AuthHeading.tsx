/** Page title and intro for the sign-in pages. */
export function AuthHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8">
      <h1 className="font-heading text-[2.5rem] leading-[1.05] font-normal tracking-[-0.02em] text-balance sm:text-5xl">
        {title}
      </h1>
      {children && <div className="mt-4 text-lg text-pretty text-muted-foreground">{children}</div>}
    </div>
  )
}
