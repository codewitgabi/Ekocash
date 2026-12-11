/**
 * The site's public address (SITE_URL, e.g. https://ekocash.ng), for share
 * previews, the sitemap and robots.txt. Link previews need absolute URLs, so
 * production refuses to build without it; development uses localhost.
 */
export function siteUrl(): URL {
  const value = process.env.SITE_URL?.trim()
  if (value) return new URL(value)
  if (process.env.NODE_ENV === "production") {
    throw new Error("SITE_URL must be set in production (e.g. https://ekocash.ng), so shared links show the right preview.")
  }
  return new URL(`http://localhost:${process.env.PORT ?? 3000}`)
}
