import {
  BadgeCheckIcon,
  CircleAlertIcon,
  CirclePauseIcon,
  ClockIcon,
  RotateCcwIcon,
  SearchCheckIcon,
  TruckIcon,
  TriangleAlertIcon,
  XCircleIcon,
  type LucideIcon,
} from "lucide-react"

/** One source of truth for order status → customer label, chip tone, icon. */

export type OrderStatus =
  | "CREATED"
  | "AWAITING_PAYMENT"
  | "PAID"
  | "QUEUED"
  | "DELIVERING"
  | "DELIVERY_UNCONFIRMED"
  | "DELIVERY_ON_HOLD"
  | "DELIVERED"
  | "FLAGGED_FOR_REVIEW"
  | "EXPIRED"
  | "PAYMENT_FAILED"
  | "DELIVERY_FAILED"
  | "REFUND_PENDING"
  | "REFUNDED"
  | "DISPUTED"

export type StatusTone = "muted" | "brand" | "primary" | "success" | "warning" | "destructive" | "secondary"

type StatusMeta = { label: string; tone: StatusTone; icon: LucideIcon }

export const STATUS_META: Record<OrderStatus, StatusMeta> = {
  CREATED: { label: "Waiting for payment", tone: "muted", icon: ClockIcon },
  AWAITING_PAYMENT: { label: "Waiting for payment", tone: "muted", icon: ClockIcon },
  PAID: { label: "Paid · Starting delivery", tone: "brand", icon: BadgeCheckIcon },
  QUEUED: { label: "Paid · Starting delivery", tone: "brand", icon: BadgeCheckIcon },
  DELIVERING: { label: "Delivering now", tone: "primary", icon: TruckIcon },
  // Customers see a send the game hasn't confirmed, or one an admin must retry, as still in progress.
  DELIVERY_UNCONFIRMED: { label: "Delivering now", tone: "primary", icon: TruckIcon },
  DELIVERY_ON_HOLD: { label: "Delivering now", tone: "primary", icon: TruckIcon },
  DELIVERED: { label: "Delivered", tone: "success", icon: BadgeCheckIcon },
  FLAGGED_FOR_REVIEW: { label: "Quick check in progress", tone: "warning", icon: SearchCheckIcon },
  EXPIRED: { label: "Expired", tone: "muted", icon: XCircleIcon },
  PAYMENT_FAILED: { label: "Payment failed", tone: "muted", icon: XCircleIcon },
  // Only older orders end here; now they're refunded or held for an admin.
  DELIVERY_FAILED: { label: "Delivery problem", tone: "destructive", icon: TriangleAlertIcon },
  REFUND_PENDING: { label: "Refund in progress", tone: "secondary", icon: RotateCcwIcon },
  REFUNDED: { label: "Refunded", tone: "secondary", icon: RotateCcwIcon },
  DISPUTED: { label: "Under review", tone: "warning", icon: CircleAlertIcon },
}

/** Where staff need the real state, which customers aren't told. */
const STAFF_STATUS_META: Partial<Record<OrderStatus, StatusMeta>> = {
  DELIVERY_UNCONFIRMED: { label: "Delivery unconfirmed", tone: "warning", icon: CircleAlertIcon },
  DELIVERY_ON_HOLD: { label: "Delivery on hold", tone: "warning", icon: CirclePauseIcon },
}

export function staffStatusMeta(status: OrderStatus): StatusMeta {
  return STAFF_STATUS_META[status] ?? STATUS_META[status]
}

/** The happy path, in order, as customers see it on the status page. */
export const TIMELINE_STEPS = ["Created", "Paid", "Delivering", "Delivered"] as const
