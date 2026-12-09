/** Titled section on the how-it-works page. */
export function HowSection({ id, title, intro, children }: { id: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="font-heading text-3xl tracking-tight sm:text-4xl">
        {title}
      </h2>
      {intro && <p className="mt-3 max-w-2xl text-lg text-pretty text-muted-foreground">{intro}</p>}
      <div className="mt-8">{children}</div>
    </section>
  )
}
