/** Title and short intro for the staff sign-in steps. */
export function AdminAuthHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight text-balance">{title}</h1>
      {children && <div className="mt-2 text-sm text-pretty text-muted-foreground">{children}</div>}
    </div>
  )
}
