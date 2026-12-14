/*
 * Staff console service worker (scope /admin/). Shows the backend's push
 * alerts (staff-alerts-handoff.md) and opens the right page when one is
 * tapped. The wording matches lib/admin/staff-alerts.ts; change both together.
 * Nothing is cached: the console always loads fresh.
 */

const units = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 })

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

const ICON = "/icon-192.png"

self.addEventListener("install", () => self.skipWaiting())
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()))

/** Apple browsers stop delivering pushes to a site that doesn't show one each time. */
const mustAlwaysShow = /Safari/.test(navigator.userAgent) && !/Chrome|Chromium|Edg|Firefox/.test(navigator.userAgent)

async function consoleInFront() {
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true })
  return windows.some((w) => w.focused && w.visibilityState === "visible" && new URL(w.url).pathname.startsWith("/admin"))
}

/** One notification per kind; a second alert of the same kind counts up instead of stacking. */
async function show(alert) {
  const order = alert.order
  let tag
  let title
  let body
  let url

  if (alert.type === "order.queued" && order) {
    tag = "orders-queued"
    url = "/admin/queue"
    title = QUEUED_TITLES[alert.reason] || QUEUED_TITLES.paid
    const waiting = alert.queue && alert.queue.waiting > 1 ? ` · ${units.format(alert.queue.waiting)} waiting` : ""
    body = `${order.ref} · ${units.format(order.units)} Game Naira${waiting}`
  } else if (alert.type === "order.flagged" && order) {
    tag = "orders-flagged"
    url = "/admin/review"
    title = "Order held for review"
    const why = REVIEW_LABELS[order.reviewReason]
    body = why ? `${order.ref} · ${why}` : order.ref
  } else if (alert.type === "test") {
    tag = "test"
    url = "/admin"
    title = "Notifications are on"
    body = "This device will get an alert when an order is ready to deliver."
  } else {
    return
  }

  const open = await self.registration.getNotifications({ tag })
  const count = open.reduce((n, item) => Math.max(n, (item.data && item.data.count) || 1), 0) + 1
  if (open.length && tag === "orders-queued") title = `${count} orders to deliver`
  if (open.length && tag === "orders-flagged") title = `${count} orders held for review`
  if (open.length && tag !== "test") body = `Latest: ${body}`

  await self.registration.showNotification(title, {
    body,
    tag,
    renotify: tag !== "test",
    icon: ICON,
    badge: ICON,
    timestamp: Date.parse(alert.at) || Date.now(),
    data: { url, count: open.length ? count : 1 },
  })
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
      const fresh = event.newSubscription || (key ? await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }) : null)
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
