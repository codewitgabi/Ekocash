/**
 * Site settings and content (admin settings / content table).
 *
 * Fixture until the settings API is connected: replace the body of getSiteSettings() with the settings
 * API call. Bracketed values are placeholders the admin fills in; never
 * hard-code real values here.
 */

export type SiteSettings = {
  brandName: string
  registeredName: string
  cacNo: string
  supportEmail: string
  /** Human label for delivery hours, e.g. "9am – 9pm daily". */
  hoursLabel: string
  /** 24h "HH:mm" in Africa/Lagos time. */
  opensAt: string
  closesAt: string
  /** Only set once real delivery data exists (from reports). */
  averageDeliveryMinutes: number | null
  /** Optional closed / low-stock banner message. */
  notice: string | null
}

const FIXTURE: SiteSettings = {
  brandName: "Ekocash",
  registeredName: "[REGISTERED NAME]",
  cacNo: "[CAC_NO]",
  supportEmail: "[SUPPORT_EMAIL]",
  hoursLabel: "[HOURS]",
  opensAt: "09:00",
  closesAt: "21:00",
  averageDeliveryMinutes: null,
  notice: null,
}

export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache"
  return FIXTURE
}
