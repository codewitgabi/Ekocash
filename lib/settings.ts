/**
 * Site settings and content (admin settings / content table).
 *
 * Fixture until the settings API is connected: replace the body of getSiteSettings() with the settings
 * API call. Bracketed values are placeholders the admin fills in; never
 * hard-code real values here.
 */

/** Order caps in kobo. null = no cap set, so nothing is shown or enforced. */
export type OrderLimits = {
  firstOrderMaxKobo: number | null
  perOrderMaxKobo: number | null
  dailyMaxKobo: number | null
}

export type SiteSettings = {
  brandName: string
  /** The game the cash is for (shown in confirmations, never as our brand). */
  gameName: string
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
  limits: OrderLimits
}

const FIXTURE: SiteSettings = {
  brandName: "Ekocash",
  gameName: "Lagos Life",
  registeredName: "[REGISTERED NAME]",
  cacNo: "[CAC_NO]",
  supportEmail: "[SUPPORT_EMAIL]",
  hoursLabel: "[HOURS]",
  opensAt: "09:00",
  closesAt: "21:00",
  averageDeliveryMinutes: null,
  notice: null,
  limits: { firstOrderMaxKobo: null, perOrderMaxKobo: null, dailyMaxKobo: null },
}

export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache"
  return FIXTURE
}
