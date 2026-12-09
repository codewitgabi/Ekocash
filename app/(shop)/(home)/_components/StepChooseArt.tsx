import { cn } from "@/lib/utils"

const CHIPS = [
  { name: "Starter", units: "10k" },
  { name: "Regular", units: "25k", selected: true },
  { name: "Big", units: "50k" },
  { name: "Mega", units: "100k" },
]

/** Illustration: a row of package chips with one picked. */
export function StepChooseArt() {
  return (
    <div aria-hidden="true" className="flex flex-col items-center gap-4">
      <div className="flex gap-2">
        {CHIPS.map((chip) => (
          <div
            key={chip.name}
            data-art-item
            className={cn(
              "flex w-16 flex-col items-center gap-1 rounded-xl border bg-card py-3",
              chip.selected &&
                "-translate-y-1 border-primary-edge bg-primary text-primary-foreground shadow-[0_10px_24px_-10px_rgb(193_95_60/0.7)]"
            )}
          >
            <span className="text-[0.65rem] font-medium tracking-wide uppercase opacity-70">
              {chip.name}
            </span>
            <span className="data text-xl">{chip.units}</span>
          </div>
        ))}
      </div>
      <span
        data-art-item
        className="rounded-full bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-xs"
      >
        25,000 Game Naira selected
      </span>
    </div>
  )
}
