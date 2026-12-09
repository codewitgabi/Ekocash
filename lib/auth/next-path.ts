/**
 * Only allow same-site paths as a post-login destination, so a crafted
 * ?next= link can't send someone to another site.
 */
export function safeNextPath(value: unknown): string | null {
  if (typeof value !== "string") return null
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null
  if (value.startsWith("/login") || value.startsWith("/welcome")) return null
  return value
}
