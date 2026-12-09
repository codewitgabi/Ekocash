/** Times are shown in Lagos time everywhere, so server and browser agree. */

const time = new Intl.DateTimeFormat("en-NG", { timeZone: "Africa/Lagos", hour: "numeric", minute: "2-digit" })
const date = new Intl.DateTimeFormat("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric" })
const dateTime = new Intl.DateTimeFormat("en-NG", {
  timeZone: "Africa/Lagos",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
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
