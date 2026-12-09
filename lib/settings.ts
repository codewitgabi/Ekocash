import { cacheTag } from "next/cache"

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
  /** Paid orders above this are held for review (backend). */
  reviewOverKobo: number | null
  /** More than `maxOrders` paid orders within `perHours` are held for review (backend). */
  velocity: { maxOrders: number; perHours: number } | null
}

/**
 * Set when an admin closes the shop (outside normal hours handling).
 * "queue": orders still go through and are delivered on reopening.
 * "block": no new orders until reopening.
 */
export type ShopClosure = {
  /** Shown to customers, e.g. "Monday at 9am". */
  reopensLabel: string
  ordering: "queue" | "block"
}

export type SiteSettings = {
  brandName: string
  /** The game the cash is for (shown in confirmations, never as our brand). */
  gameName: string
  registeredName: string
  cacNo: string
  supportEmail: string
  /** How soon support replies, e.g. "within 2 hours during delivery hours". */
  supportReplyTime: string
  /** Human label for delivery hours, e.g. "9am – 9pm daily". */
  hoursLabel: string
  /** 24h "HH:mm" in Africa/Lagos time. */
  opensAt: string
  closesAt: string
  /** Only set once real delivery data exists (from reports). */
  averageDeliveryMinutes: number | null
  /** Optional banner shown above every shop page. */
  notice: string | null
  /** Under the delivery hours on the home page. */
  deliveryPromise: string
  limits: OrderLimits
  /** Warn staff when a float account has less than this available. */
  lowFloatUnits: number
  /** null while the shop is open. */
  closure: ShopClosure | null
}

const FIXTURE: SiteSettings = {
  brandName: "Ekocash",
  gameName: "Lagos Life",
  registeredName: "[REGISTERED NAME]",
  cacNo: "[CAC_NO]",
  supportEmail: "[SUPPORT_EMAIL]",
  supportReplyTime: "[REPLY_TIME]",
  hoursLabel: "[HOURS]",
  opensAt: "09:00",
  closesAt: "21:00",
  averageDeliveryMinutes: null,
  notice: null,
  deliveryPromise: "Orders placed outside these hours are delivered as soon as we open. Your order page always shows where things stand.",
  limits: { firstOrderMaxKobo: null, perOrderMaxKobo: null, dailyMaxKobo: null, reviewOverKobo: null, velocity: null },
  lowFloatUnits: 200_000,
  closure: null,
}

/** Cache tag for the settings; updateTag() it after changing them. */
export const SETTINGS_TAG = "site-settings"

/** Server memory until the settings API is connected; resets on restart. */
const store = ((globalThis as { __ekSettings?: SiteSettings }).__ekSettings ??= { ...FIXTURE })
// Settings kept across a dev reload may predate newer fields.
store.lowFloatUnits ??= FIXTURE.lowFloatUnits
store.deliveryPromise ??= FIXTURE.deliveryPromise
store.limits = { ...FIXTURE.limits, ...store.limits }

export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache"
  cacheTag(SETTINGS_TAG)
  return { ...store }
}

/** Server only. Call updateTag(SETTINGS_TAG) afterwards. */
export function changeSiteSettings(change: Partial<SiteSettings>) {
  Object.assign(store, change)
}
