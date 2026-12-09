/** Report date ranges in Lagos days, read from and written to the URL. Shared by server and browser. */

export const MAX_REPORT_DAYS = 92
export const RANGE_PRESETS = [7, 14, 30, 90] as const

const LAGOS_OFFSET_MS = 60 * 60_000
const DAY_MS = 24 * 60 * 60_000

export type ReportRange = { from: string; to: string; days: number }

/** Timestamp → "2026-12-09" in Lagos. */
export function lagosDay(ms: number): string {
  return new Date(ms + LAGOS_OFFSET_MS).toISOString().slice(0, 10)
}

/** "2026-12-09" → midnight that day in Lagos. */
export function dayStart(day: string): number {
  return Date.parse(`${day}T00:00:00Z`) - LAGOS_OFFSET_MS
}

export function addDays(day: string, n: number): string {
  return lagosDay(dayStart(day) + n * DAY_MS + LAGOS_OFFSET_MS / 2)
}

const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

/** From ?from=&to= (inclusive), defaulting to the last 14 days; never in the future, never over MAX_REPORT_DAYS. */
export function parseReportRange(params: Record<string, string | string[] | undefined>, now: number): ReportRange {
  const today = lagosDay(now)
  let to = isDay(one(params.to)) ? one(params.to)! : today
  if (to > today) to = today
  let from = isDay(one(params.from)) ? one(params.from)! : addDays(to, -13)
  if (from > to) from = to
  if (Math.round((dayStart(to) - dayStart(from)) / DAY_MS) + 1 > MAX_REPORT_DAYS) from = addDays(to, -(MAX_REPORT_DAYS - 1))
  return { from, to, days: Math.round((dayStart(to) - dayStart(from)) / DAY_MS) + 1 }
}

export function rangeQuery(range: Pick<ReportRange, "from" | "to">): string {
  return `?from=${range.from}&to=${range.to}`
}
