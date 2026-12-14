const percent = new Intl.NumberFormat("en-NG", { style: "percent", maximumFractionDigits: 1 })

/** 0.973 → "97.3%"; null (nothing to measure yet) → "—". */
export function formatRate(rate: number | null): string {
  return rate === null ? "—" : percent.format(rate)
}
