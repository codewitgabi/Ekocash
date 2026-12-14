const STATS = [
  { title: "Flutterwave", body: "verifies every payment" },
  { title: "Live tracking", body: "for every order" },
  { title: "Automatic", body: "delivery, any time of day" },
]

/** Trust facts along the bottom of the hero. No invented numbers. */
export function HeroStats() {
  return (
    <div className="border-t border-white/10">
      <dl className="mx-auto grid max-w-6xl grid-cols-3 divide-x divide-white/10">
        {STATS.map(({ title, body }) => (
          <div key={title} className="flex flex-col gap-1 px-3 py-5 sm:px-8 sm:py-7">
            <dt className="font-heading text-base leading-tight sm:text-2xl">{title}</dt>
            <dd className="text-xs text-[#f5efea]/65 sm:text-sm">{body}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
