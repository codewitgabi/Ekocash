import "server-only"

import { staffData } from "@/lib/admin/api"
import type { AuditEntry } from "@/lib/admin/audit"
import type { FloatAccountView } from "@/lib/admin/float-types"
import { toAudit, type AuditDto } from "@/lib/admin/ops-types"
import { toMs } from "@/lib/backend"

const LAGOS_OFFSET_MS = 60 * 60_000 // UTC+1, no daylight saving

/** Midnight today in Lagos, as a timestamp. */
export function startOfLagosDay(now: number): number {
  const day = 24 * 60 * 60_000
  return Math.floor((now + LAGOS_OFFSET_MS) / day) * day - LAGOS_OFFSET_MS
}

export type Overview = {
  today: {
    paidOrders: number
    /** Naira orders only. */
    revenueKobo: number
    /** Cedi orders only; never added to the naira figure. */
    revenuePesewas: number
    /** Orders delivered by the system today, without an admin resolving them. */
    deliveredAuto: number
    /** Delivered ÷ delivery attempts finished today, 0–1; null before any. */
    successRate: number | null
    medianDeliveryMinutes: number | null
  }
  needAttention: { unconfirmed: number; onHold: number; flagged: number; disputed: number }
  float: FloatAccountView[]
  /** The latest 10 audit entries. */
  recentActivity: AuditEntry[]
}

type OverviewDto = Omit<Overview, "today" | "needAttention" | "float" | "recentActivity"> & {
  today: Omit<Overview["today"], "revenuePesewas"> & { revenuePesewas?: number }
  needAttention: Omit<Overview["needAttention"], "onHold"> & { onHold?: number }
  float: (Omit<FloatAccountView, "lastReconciled"> & { lastReconciled: { at: string; staffName: string | null } | null })[]
  recentActivity: AuditDto[]
}

/** The console home's numbers for today (Lagos day), from the backend. */
export async function getOverview(): Promise<Overview> {
  const d = await staffData<OverviewDto>("/admin/overview")
  return {
    ...d,
    today: { ...d.today, revenuePesewas: d.today.revenuePesewas ?? 0 },
    needAttention: { ...d.needAttention, onHold: d.needAttention.onHold ?? 0 },
    float: d.float.map((a) => ({
      ...a,
      lastReconciled: a.lastReconciled
        ? { at: toMs(a.lastReconciled.at) ?? 0, staffName: a.lastReconciled.staffName ?? "A former staff member" }
        : null,
    })),
    recentActivity: d.recentActivity.map(toAudit),
  }
}
