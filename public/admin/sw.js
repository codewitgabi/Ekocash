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

function paymentAmount(minor, currency) {
  if (currency === "NGN") return naira(minor)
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

const plural = (n, one, many) => `${units.format(n)} ${n === 1 ? one : many}`
const orderUrl = (ref) => `/admin/orders/${encodeURIComponent(ref)}`

const QUEUED_TITLES = {
  paid: "New order to deliver",
  approved: "Approved order to deliver",
  requeued: "Order back in the queue",
  released: "Order back in the queue",
}

const REVIEW_LABELS = {
  underpaid: "Paid less than the total",
  overpaid: "Paid more than the total",
  late_payment: "Paid after the order expired",
  first_large: "Large first order",
  velocity: "Many orders in a short time",
  blocklist: "Matches the blocklist",
  payment_not_found: "Flutterwave doesn't show this payment",
}

const FAIL_LABELS = {
  username_not_found: "username not found",
  cannot_receive: "account can't receive game cash",
  not_enough_float: "not enough game cash to send",
  game_unavailable: "game down or not responding",
  other: "something else went wrong",
}

/** When a second alert of a kind arrives before the first is dismissed, the title counts them. */
const COUNTED = {
  "orders-queued": (n) => `${n} orders to deliver`,
  "orders-flagged": (n) => `${n} orders held for review`,
  "orders-failed": (n) => `${n} deliveries failed`,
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

/** { tag, title, body, url } for an alert. Unknown or incomplete alerts still show, as a generic one. */
function describe(alert) {
  const order = alert.order
  switch (alert.type) {
    case "order.queued":
      if (!order) break
      return {
        tag: "orders-queued",
        url: "/admin/queue",
        title: QUEUED_TITLES[alert.reason] || QUEUED_TITLES.paid,
        body: `${order.ref} · ${units.format(order.units)} Game Naira${alert.queue && alert.queue.waiting > 1 ? ` · ${units.format(alert.queue.waiting)} waiting` : ""}`,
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
    case "order.delivery_failed":
      if (!order) break
      return {
        tag: "orders-failed",
        url: orderUrl(order.ref),
        title: "Delivery failed",
        body: `${order.ref} · ${FAIL_LABELS[alert.reason] || FAIL_LABELS.other}`,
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
  const { tag, ...text } = describe(alert)
  let { title, body, url } = text
  const open = await self.registration.getNotifications({ tag })
  const count = open.reduce((n, item) => Math.max(n, (item.data && item.data.count) || 1), 0) + 1
  if (open.length && COUNTED[tag]) {
    title = COUNTED[tag](count)
    body = `Latest: ${body}`
    // Several different orders: the list page, not the latest one.
    if (tag === "orders-failed" || tag === "payments-check" || tag === "support") url = "/admin/orders"
  }

  await self.registration.showNotification(title, {
    body,
    tag,
    renotify: tag !== "test",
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
        if (!moved) existing.postMessage({ type: "open", url: target.pathname })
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
