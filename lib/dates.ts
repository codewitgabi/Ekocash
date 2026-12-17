/**
 * Times are shown in Lagos time everywhere, so server and browser agree.
 * `hour12` is explicit because the en-NG locale defaults to a 24-hour clock.
 */

const time = new Intl.DateTimeFormat("en-NG", { timeZone: "Africa/Lagos", hour: "numeric", minute: "2-digit", hour12: true })
const date = new Intl.DateTimeFormat("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric" })
const dateTime = new Intl.DateTimeFormat("en-NG", {
  timeZone: "Africa/Lagos",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
})

/** 1733740920000 → "9:42 am" */
export function formatTime(ms: number): string {
  return time.format(ms)
}

/** 1733740920000 → "9 Dec 2026, 9:42 am" */
export function formatDateTime(ms: number): string {
  return dateTime.format(ms)
}

/** 1733740920000 → "9 Dec 2026" */
export function formatDate(ms: number): string {
  return date.format(ms)
}

/** "09:00" → "9am", "21:30" → "9:30pm" */
export function formatClockLabel(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number)
  const suffix = h < 12 ? "am" : "pm"
  const hour = h % 12 === 0 ? 12 : h % 12
  return m === 0 ? `${hour}${suffix}` : `${hour}:${String(m).padStart(2, "0")}${suffix}`
}

/** "2026-12-09" → midnight that day in Lagos (UTC+1, no daylight saving), as a timestamp. */
export function lagosDayStart(date: string): number {
  const [y, m, d] = date.split("-").map(Number)
  return Date.UTC(y, m - 1, d) - 60 * 60_000
}
