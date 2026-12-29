import { cacheLife, cacheTag } from "next/cache"

import { backend } from "@/lib/backend"

/**
 * Site settings and content, from the backend.
 * The shop reads the public part (GET /settings); the console reads the
 * staff part (getAdminSettings in lib/admin/settings.ts).
 */

/** The caps customers see: for naira orders in kobo, for cedi orders in pesewas. null = no cap. */
export type PublicLimits = {
  firstOrderMaxKobo: number | null
  perOrderMaxKobo: number | null
  dailyMaxKobo: number | null
  firstOrderMaxPesewas: number | null
  perOrderMaxPesewas: number | null
  dailyMaxPesewas: number | null
}

/** Every limit, as admins edit them. */
export type OrderLimits = PublicLimits & {
  /** Paid orders above this are held for review. */
  reviewOverKobo: number | null
  reviewOverPesewas: number | null
  /** More than `maxOrders` paid orders within `perHours` are held for review. */
  velocity: { maxOrders: number; perHours: number } | null
}

export type SiteSettings = {
  brandName: string
  /** The game the cash is for (shown in confirmations, never as the shop's brand). */
  gameName: string
  /** These four show a bracketed placeholder until an admin sets them; the console warns until then. */
  registeredName: string
  cacNo: string
  supportEmail: string
  /** How soon support replies, e.g. "within 2 hours". */
  supportReplyTime: string
  /** Optional banner shown above every shop page. */
  notice: string | null
  /** Completes "Delivered automatically, …", e.g. "usually within 2 minutes of payment". */
  deliveryTimeText: string
  /** Naira per cedi, as a decimal string ("110.5"). null: cedi orders are off. */
  ghsRate: string | null
  limits: PublicLimits
}

/** Shown where a content field isn't set yet. The console's Content tab recognises these. */
export const CONTENT_PLACEHOLDERS = {
  registeredName: "[REGISTERED NAME]",
  cacNo: "[CAC_NO]",
  supportEmail: "[SUPPORT_EMAIL]",
  supportReplyTime: "[REPLY_TIME]",
} as const

const NO_LIMITS: PublicLimits = {
  firstOrderMaxKobo: null,
  perOrderMaxKobo: null,
  dailyMaxKobo: null,
  firstOrderMaxPesewas: null,
  perOrderMaxPesewas: null,
  dailyMaxPesewas: null,
}

/** What the backend uses until an admin saves; also the fallback if it can't be reached. */
const DEFAULTS: SiteSettings = {
  brandName: "Ekocash",
  gameName: "Lagos Life",
  ...CONTENT_PLACEHOLDERS,
  notice: null,
  deliveryTimeText: "usually within 2 minutes of payment",
  ghsRate: null,
  limits: NO_LIMITS,
}

/** The backend's JSON: the four content fields are null until set. */
export type SettingsDto = Omit<SiteSettings, keyof typeof CONTENT_PLACEHOLDERS> & {
  [K in keyof typeof CONTENT_PLACEHOLDERS]: string | null
}

export function withPlaceholders<T extends SettingsDto>(
  d: T
): Omit<T, keyof typeof CONTENT_PLACEHOLDERS> & Pick<SiteSettings, keyof typeof CONTENT_PLACEHOLDERS> {
  return {
    ...d,
    // An older backend sends neither: cedi orders are then off.
    ghsRate: d.ghsRate ?? null,
    limits: { ...NO_LIMITS, ...d.limits },
    registeredName: d.registeredName ?? CONTENT_PLACEHOLDERS.registeredName,
    cacNo: d.cacNo ?? CONTENT_PLACEHOLDERS.cacNo,
    supportEmail: d.supportEmail ?? CONTENT_PLACEHOLDERS.supportEmail,
    supportReplyTime: d.supportReplyTime ?? CONTENT_PLACEHOLDERS.supportReplyTime,
  }
}

/** Cache tag for the settings; updateTag() it after an admin saves. */
export const SETTINGS_TAG = "site-settings"

/** The last settings the backend sent, kept by this server for outages. */
const lastGood = globalThis as { __ekLastSettings?: SiteSettings }

/**
 * The public settings, cached for a minute (and cleared when an admin saves
 * through the console). If the backend can't be reached, the last settings
 * it sent are used for 30 seconds (or the defaults, if it never answered),
 * so every page still loads with the shop's real content.
 */
export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache"
  cacheTag(SETTINGS_TAG)
  const res = await backend<SettingsDto>("/settings", { anonymous: true })
  if (!res.ok) {
    console.error(`[settings] couldn't load settings (${res.error})`)
    cacheLife({ stale: 300, revalidate: 30, expire: 300 })
    return lastGood.__ekLastSettings ?? DEFAULTS
  }
  cacheLife("minutes")
  const settings = withPlaceholders(res.data)
  lastGood.__ekLastSettings = settings
  return settings
}
