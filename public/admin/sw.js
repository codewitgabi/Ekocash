/*
 * Staff console service worker (scope /admin/). Shows the backend's push
 * alerts and opens the right page when one is tapped. The wording matches
 * lib/admin/staff-alerts.ts; change both together.
 * Nothing is cached: the console always loads fresh.
 */

const units = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 })
const naira = (kobo) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: kobo % 100 ? 2 : 0,
  }).format(kobo / 100)

const cedis = new Intl.NumberFormat("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Like formatMoney() in lib/money.ts: "₦6,000", "GH₵55.00". */
function paymentAmount(minor, currency) {
  if (currency === "NGN") return naira(minor)
  if (currency === "GHS") return `GH₵${cedis.format(minor / 100)}`
  try {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(minor / 100)
  } catch {
    return `${currency} ${(minor / 100).toFixed(2)}`
  }
}

function shortDay(day) {
  const date = new Date(`${day}T12:00:00Z`)
  return Number.isNaN(date.getTime()) ? day : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })
}

const dateTime = new Intl.DateTimeFormat("en-NG", {
  timeZone: "Africa/Lagos",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
})

const plural = (n, one, many) => `${units.format(n)} ${n === 1 ? one : many}`
const orderUrl = (ref) => `/admin/orders/${encodeURIComponent(ref)}`

const REVIEW_LABELS = {
  underpaid: "Paid less than the total",
  overpaid: "Paid more than the total",
  late_payment: "Paid after the order expired",
  first_large: "Large first order",
  velocity: "Many orders in a short time",
  blocklist: "Matches the blocklist",
  payment_not_found: "Flutterwave doesn't show this payment",
}

const ERROR_LABELS = {
  username_not_found: "Username not found",
  cannot_receive: "Account can't receive",
  not_enough_float: "Not enough float",
  game_unavailable: "Game not responding",
  timeout: "No reply in time",
  rate_limited: "Game rate limit",
  session_expired: "Float account signed out",
  wrong_pin: "The game said the PIN is wrong",
  sending_locked: "The game locked sending",
  captcha_required: "The game asked for a CAPTCHA",
  login_failed: "Couldn't sign in to the game",
  popup_blocked: "An unknown pop-up blocked it",
  form_mismatch: "The send form didn't show what was typed",
  agent_not_configured: "The worker's game login isn't set up",
  unexpected_response: "The game's answer didn't add up",
  unknown: "Unknown error",
}

/** When a second alert of a kind arrives before the first is dismissed, the title counts them. */
const COUNTED = {
  "deliveries-unconfirmed": (n) => `${n} deliveries unconfirmed`,
  "orders-flagged": (n) => `${n} orders held for review`,
  "payments-check": (n) => `${n} payments to check`,
  support: (n) => `${n} new support messages`,
}

const ICON = "/icon-192.png"

self.addEventListener("install", () => self.skipWaiting())
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()))

/** Apple browsers stop delivering pushes to a site that doesn't show one each time. */
const mustAlwaysShow = /Safari/.test(navigator.userAgent) && !/Chrome|Chromium|Edg|Firefox/.test(navigator.userAgent)

async function consoleInFront() {
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true })
  return windows.some((w) => w.focused && w.visibilityState === "visible" && new URL(w.url).pathname.startsWith("/admin"))
}

/** { tag, title, body, url, urgent } for an alert. Unknown or incomplete alerts still show, as a generic one. */
function describe(alert) {
  const order = alert.order
  switch (alert.type) {
    case "delivery.unconfirmed": {
      if (!order) break
      const code = alert.delivery && alert.delivery.errorCode
      const error = code ? ERROR_LABELS[code] || code : null
      return {
        tag: "deliveries-unconfirmed",
        url: "/admin/deliveries",
        title: "Delivery unconfirmed",
        body: `${order.ref} · ${units.format(order.units)} Game Naira${error ? ` · ${error}` : ""} · check whether it arrived`,
      }
    }
    case "delivery.paused": {
      const d = alert.delivery || {}
      return {
        tag: "delivery-paused",
        url: "/admin/deliveries",
        title: alert.reason === "system" ? "Delivery paused automatically" : `Delivery paused${d.staffName ? ` by ${d.staffName}` : ""}`,
        body: d.pauseReason || "Orders still go through and are sent once delivery resumes",
        urgent: alert.reason === "system",
      }
    }
    case "delivery.stalled": {
      const d = alert.delivery || {}
      if (alert.reason === "orders_refunded") {
        const n = d.refundedOrders
        return {
          tag: "delivery-stalled",
          url: "/admin/deliveries?tab=failed",
          title: `${n ? plural(n, "order", "orders") : "Orders"} refunded without being delivered`,
          body: `${n === 1 ? "It" : "They"} waited too long to be sent · check why delivery is held up`,
          urgent: true,
        }
      }
      const lastSeen = Date.parse(d.lastSeenAt || "")
      return {
        tag: "delivery-stalled",
        url: "/admin/deliveries",
        title: "Delivery has gone quiet",
        body: `${lastSeen ? `Last reached the game ${dateTime.format(lastSeen)}` : "It hasn't reached the game for a while"} · paid orders may not be going out`,
        urgent: true,
      }
    }
    case "order.flagged": {
      if (!order) break
      const why = REVIEW_LABELS[order.reviewReason] || order.reviewReason
      return {
        tag: "orders-flagged",
        url: "/admin/review",
        title: "Order held for review",
        body: why ? `${order.ref} · ${why}` : order.ref,
      }
    }
    case "payment.needs_check": {
      if (!order) break
      const p = alert.payment
      const amount = p ? paymentAmount(p.amountKobo, p.currency) : null
      const what =
        alert.reason === "second_payment"
          ? `second payment${amount ? ` of ${amount}` : ""}`
          : `paid in ${(p && p.currency) || "another currency"}${amount ? ` (${amount})` : ""}`
      return { tag: "payments-check", url: orderUrl(order.ref), title: "Payment to check", body: `${order.ref} · ${what}` }
    }
    case "support.message": {
      const s = alert.support
      if (!s) break
      return {
        tag: "support",
        url: s.orderRef ? `/admin/orders?q=${encodeURIComponent(s.orderRef)}` : "/admin/orders",
        title: "New support message",
        body: [s.ticketId, s.topic, s.orderRef].filter(Boolean).join(" · "),
      }
    }
    case "float.low": {
      const f = alert.float
      if (!f) break
      if (alert.reason === "short" && order) {
        return {
          tag: "float-low",
          url: "/admin/float",
          title: `No float covers ${order.ref}`,
          body: `It needs ${units.format(order.units)}; the most any account has is ${units.format(f.available)}`,
        }
      }
      return {
        tag: "float-low",
        url: "/admin/float",
        title: "Float low",
        body: `${f.accountLabel || "An account"} has ${units.format(f.available)} left (alert at ${units.format(f.lowFloatUnits)})`,
      }
    }
    case "reconciliation.attention": {
      const r = alert.reconciliation
      if (alert.reason === "failed") {
        return {
          tag: "reconciliation",
          url: "/admin/reconciliation",
          title: "Last night's reconciliation didn't run",
          body: (r && r.error) || "Run it again from the reconciliation page",
        }
      }
      if (!r) break
      const parts = [
        r.amountMismatch && plural(r.amountMismatch, "amount differs", "amounts differ"),
        r.missingAtFlutterwave && `${units.format(r.missingAtFlutterwave)} not at Flutterwave`,
        r.missingHere && `${units.format(r.missingHere)} missing here`,
      ].filter(Boolean)
      return {
        tag: "reconciliation",
        url: "/admin/reconciliation",
        title: `Reconciliation for ${shortDay(r.day)} needs a look`,
        body: parts.join(" · ") || "Open it to see what differs",
      }
    }
    case "staff.locked": {
      const s = alert.staff
      if (!s) break
      return {
        tag: "staff-locked",
        url: "/admin/staff",
        title: "Staff account locked",
        body: `${s.name}'s account was locked after too many wrong ${alert.reason === "code" ? "codes" : "passwords"}`,
      }
    }
    case "test":
      return { tag: "test", url: "/admin", title: "Notifications are on", body: "This device will get an alert when something needs you." }
  }
  return { tag: "other", url: "/admin", title: "Something needs you in the console", body: "Open the console to see what's new" }
}

/** One notification per kind; a second alert of the same kind counts up instead of stacking. */
async function show(alert) {
  const { tag, urgent, ...text } = describe(alert)
  let { title, body, url } = text
  const open = await self.registration.getNotifications({ tag })
  const count = open.reduce((n, item) => Math.max(n, (item.data && item.data.count) || 1), 0) + 1
  if (open.length && COUNTED[tag]) {
    title = COUNTED[tag](count)
    body = `Latest: ${body}`
    // Several different orders: the list page, not the latest one.
    if (tag === "payments-check" || tag === "support") url = "/admin/orders"
  }

  await self.registration.showNotification(title, {
    body,
    tag,
    renotify: tag !== "test",
    // Stays on screen until someone deals with it, where the browser allows.
    requireInteraction: Boolean(urgent),
    icon: ICON,
    badge: ICON,
    timestamp: Date.parse(alert.at) || Date.now(),
    data: { url, count: open.length ? count : 1, id: alert.id },
  })
}

/** The same alert can arrive twice (a retried job); the id is the same. */
async function alreadyShown(id) {
  const open = await self.registration.getNotifications()
  return open.some((n) => n.data && n.data.id === id)
}

self.addEventListener("push", (event) => {
  let alert = null
  try {
    alert = event.data ? event.data.json() : null
  } catch {
    alert = null
  }
  event.waitUntil(
    (async () => {
      if (!alert || typeof alert.type !== "string") return
      // The open console already shows it (with a sound), unless the browser insists on a notification.
      if (alert.type !== "test" && !mustAlwaysShow && (await consoleInFront())) return
      if (typeof alert.id === "string" && !mustAlwaysShow && (await alreadyShown(alert.id))) return
      await show(alert)
    })()
  )
})

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  const target = new URL((event.notification.data && event.notification.data.url) || "/admin", self.location.origin)
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true })
      const existing = windows.find((w) => new URL(w.url).pathname.startsWith("/admin"))
      if (existing) {
        await existing.focus().catch(() => undefined)
        // navigate() only works on pages this worker controls; otherwise the console moves itself.
        const moved = "navigate" in existing ? await existing.navigate(target.href).catch(() => null) : null
        if (!moved) existing.postMessage({ type: "open", url: target.pathname + target.search })
        return
      }
      await self.clients.openWindow(target.href)
    })()
  )
})

/** The browser replaced the subscription: save the new one (and drop the old) while the staff session lasts. */
self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    (async () => {
      const old = event.oldSubscription
      const key = old && old.options && old.options.applicationServerKey
      const fresh =
        event.newSubscription ||
        (key ? await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }) : null)
      if (!fresh) return
      await fetch("/admin/push", {
        method: "PUT",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...fresh.toJSON(), replaces: old ? old.endpoint : null }),
      }).catch(() => undefined)
    })()
  )
})
