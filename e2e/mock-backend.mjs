// A small in-memory stand-in for the backend API, with the same response
// envelope, error codes, tokens and rules for the parts the frontend uses. For
// the end-to-end tests (pnpm test:e2e:mock) and for working on the frontend
// without the backend. It sends no email and rate-limits only login codes.
//
//   node e2e/mock-backend.mjs            listens on :3999
//
// Test hooks, which the production API doesn't serve: GET /hooks/login-code?email=,
// POST /hooks/staff?role=, POST /hooks/pay?ref= (Flutterwave confirms a payment),
// POST /hooks/paid-order?flag=&outcome= (a paid order from a new customer, delivered automatically or held;
//   flag=wrong_currency: a US$45.00 payment for a naira order, recorded but leaving it unpaid),
// POST /hooks/game-session?needsHuman= (true: the game asks for a CAPTCHA, which also pauses delivery),
// POST /hooks/delivery-stalled?reason=&refunded= (worker_silent or orders_refunded: alerts admins).
//
// Delivery runs by itself a moment after payment. A username containing "unconfirmed" ends unconfirmed;
// one containing "notfound" is refunded with deliveryProblem username_not_found; one containing "onhold" fails
// every send and goes on hold (a retry delivers it); anything else is delivered.

import { createHmac, randomBytes, randomInt } from "node:crypto"
import { createServer } from "node:http"

const PORT = Number(process.env.MOCK_BACKEND_PORT ?? 3999)
const KEY = process.env.FRONTEND_API_KEY ?? ""
const MIN = 60_000

const id = (prefix) => `${prefix}${randomBytes(12).toString("hex")}`
const iso = (ms) => new Date(ms).toISOString()

// In-memory state, reset whenever the mock restarts.
const logins = new Map() // loginId → { email, codeHash, sentAt, expiresAt, done }
const emailState = new Map() // email → { lastSentAt, attempts, lockedUntil, latestLoginId, lastCode }
const customers = new Map() // email → { profile|null, usernames: [] }
const orders = new Map() // ref → order (with email, attempts, transfer, linkTokens)
const PACKAGES = [
  { id: "regular", name: "Regular", units: 25000, priceKobo: 600000, tag: "popular", available: true },
  { id: "big", name: "Big", units: 50000, priceKobo: 1100000, tag: "best-value", available: true },
  { id: "starter", name: "Starter", units: 10000, priceKobo: 250000, tag: null, available: true },
  { id: "mega", name: "Mega", units: 100000, priceKobo: 2150000, tag: null, available: true },
]
// Cedi prices follow the naira price at settings.ghsRate, rounded up to 50 pesewas, as the backend does.
const cediPrice = (kobo) => (settings.ghsRate ? Math.ceil(kobo / Number(settings.ghsRate) / 50) * 50 : null)
const packageOut = (x) => ({ ...x, pricePesewas: cediPrice(x.priceKobo) })
/** The per-order cap a price breaks in its currency, or null; each currency has its own caps. */
function perOrderOver(price, currency) {
  const max = currency === "GHS" ? settings.limits.perOrderMaxPesewas : settings.limits.perOrderMaxKobo
  return max !== null && price > max ? { cap: "per_order", maxKobo: max, currency } : null
}
/** "0803 123 4567" → "+2348031234567", "024 123 4567" → "+233241234567"; undefined if it isn't a mobile number. */
function mockPhone(value) {
  const v = String(value).replace(/[\s()-]/g, "")
  const ng = v.match(/^(?:\+?234|0)([789]\d{9})$/)
  if (ng) return `+234${ng[1]}`
  const gh = v.match(/^(?:\+?233|0)([25]\d{8})$/)
  return gh ? `+233${gh[1]}` : undefined
}
const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
const newRef = () => "EK-" + Array.from({ length: 6 }, () => REF_ALPHABET[randomInt(REF_ALPHABET.length)]).join("")
const idempotency = new Map() // key → { body, ref }
const settings = {
  brandName: "Ekocash",
  gameName: "Lagos Life",
  registeredName: null,
  cacNo: null,
  supportEmail: null,
  supportReplyTime: null,
  notice: null,
  deliveryTimeText: "usually within 2 minutes of payment",
  ghsRate: "110",
  limits: {
    firstOrderMaxKobo: null,
    perOrderMaxKobo: null,
    dailyMaxKobo: null,
    reviewOverKobo: null,
    firstOrderMaxPesewas: null,
    perOrderMaxPesewas: null,
    dailyMaxPesewas: null,
    reviewOverPesewas: null,
    velocity: null,
  },
  delivery: {
    timeoutSeconds: 240,
    maxRetries: 3,
    retryScheduleSeconds: [30, 120],
    autoPauseAfterFailures: 5,
    refundAfterMinutes: 60,
    lowFloatUnits: 200000,
    deliveryTimeText: "usually within 2 minutes of payment",
  },
}
const deliveryState = { state: "running", pause: null }
const gameSession = {
  account: "eko_cash_official",
  savedAt: iso(Date.now() - 5 * 60 * MIN),
  lastOkAt: iso(Date.now() - 2 * MIN),
  needsHuman: false,
  lastError: null,
}
const publicSettings = () => ({
  ...settings,
  delivery: undefined,
  limits: {
    firstOrderMaxKobo: settings.limits.firstOrderMaxKobo,
    perOrderMaxKobo: settings.limits.perOrderMaxKobo,
    dailyMaxKobo: settings.limits.dailyMaxKobo,
    firstOrderMaxPesewas: settings.limits.firstOrderMaxPesewas,
    perOrderMaxPesewas: settings.limits.perOrderMaxPesewas,
    dailyMaxPesewas: settings.limits.dailyMaxPesewas,
  },
})
const SCREENSHOT = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64")
const popup = (n, extra) => ({
  id: `popup_${n}`,
  signature: `a91f03c2${n}`,
  classification: "REQUIRES_USER_ATTENTION",
  origin: "dom",
  kind: "dialog",
  rule: null,
  reason: "unrecognised and blocking",
  text: null,
  buttons: [],
  role: "dialog",
  ariaLabel: null,
  dataSlot: null,
  blocking: true,
  outerHtml: '<div role="dialog">…</div>',
  hasScreenshot: false,
  firstSeen: iso(Date.now() - 26 * 60 * MIN),
  lastSeen: iso(Date.now() - n * 60 * MIN),
  seenCount: 1,
  ...extra,
})
const popups = [
  popup(1, {
    text: "Weekend tournament! Join now and win ₦***",
    buttons: ["Join", "Not now"],
    dataSlot: "dialog-content",
    outerHtml:
      '<div role="dialog" data-slot="dialog-content"><h2>Weekend tournament!</h2><button>Join</button><button>Not now</button></div>',
    hasScreenshot: true,
    seenCount: 7,
  }),
  popup(2, {
    classification: "SECURITY_RELATED",
    reason: "keyword 'verify your'",
    text: "Verify your phone number to keep playing",
    buttons: ["Verify", "Later"],
  }),
  popup(3, {
    classification: "SAFE_TO_DISMISS",
    rule: "cookie_banner",
    reason: "rule cookie_banner",
    text: "We use cookies",
    buttons: ["Accept all", "Essential only"],
    blocking: false,
    seenCount: 3,
  }),
]
const popupRules = new Map() // id → { id, name, rule, active, updatedByName, updatedAt }
const RULE_KEYS = [
  "name",
  "classification",
  "description",
  "text_all",
  "text_any",
  "buttons_any",
  "roles",
  "data_slot",
  "origins",
  "allow_sensitive",
  "plan",
  "requires_setting",
]
/** [field, code or explanation] for the first thing wrong with a rule, or null. */
function ruleProblem(rule, id) {
  const unknown = Object.keys(rule).find((key) => !RULE_KEYS.includes(key))
  if (unknown) return [unknown, "unknown field"]
  for (const step of rule.plan ?? []) {
    if (!/^(close_button|neutral|backdrop|escape|wait:|button:|accept|dismiss|close_page)/.test(step))
      return ["plan", `unknown step '${step}'`]
    if (/^button:.*(send|pay|transfer|confirm)/i.test(step)) return ["plan", `the bot never presses '${step.slice(7)}'`]
  }
  if (!["text_all", "text_any", "buttons_any", "roles", "data_slot"].some((key) => rule[key]?.length))
    return ["text_any", "a rule needs something to match on"]
  if ([...popupRules.values()].some((r) => r.id !== id && r.name === rule.name)) return ["name", null]
  return null
}
const customerSessions = new Map() // token → { email, expiresAt }
const staff = new Map() // id → { id, name, email, role, password, totp, pendingTotp, backup[], active, lastStep, codeFails, codeLockedUntil, pwFails, pwLockedUntil }
const signIns = new Map() // signInId → { staffId, expiresAt, setupConfirmed, done }
const staffSessions = new Map() // token → { staffId, expiresAt }
const alertStreams = new Set() // { res, role }
const pushDevices = new Map() // endpoint → staffId
let alertSeq = 0
// A real P-256 public key, so browsers accept it; the mock never sends pushes.
const MOCK_VAPID_PUBLIC_KEY = "BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U"
// Every alert goes to admins; reporting staff get none.
function alert(type, o, reason = null, extra = {}) {
  const event = {
    id: `evt_${String(++alertSeq).padStart(12, "0")}`,
    type,
    at: iso(Date.now()),
    reason,
    order: o
      ? {
          ref: o.ref,
          packageName: o.packageName,
          units: o.units,
          totalKobo: o.totalKobo,
          reviewReason: type === "order.flagged" ? (o.reviewReason ?? null) : null,
        }
      : null,
    ...extra,
  }
  for (const s of alertStreams) if (s.role === "admin") s.res.write(`id: ${event.id}\ndata: ${JSON.stringify(event)}\n\n`)
}
// Automatic delivery: sends a queued order shortly after it's paid, unless delivery is paused.
function startDelivery(o) {
  if (deliveryState.state !== "running" || o.status !== "QUEUED") return
  setTimeout(() => {
    if (o.status !== "QUEUED" || deliveryState.state !== "running") return
    o.status = "DELIVERING"
    o.events.push({ status: "DELIVERING", at: iso(Date.now()) })
    setTimeout(() => finishDelivery(o), 700)
  }, 300)
}
function finishDelivery(o) {
  const now = iso(Date.now())
  const attempt = (outcome, errorCode) => ({
    n: o.sends.length + 1,
    at: now,
    outcome,
    errorCode,
    response: outcome === "sent" ? '{"status":"ok"}' : `{"status":"${errorCode}"}`,
    floatAccount: "Main",
    durationMs: 640,
    hasScreenshot: outcome === "failed",
  })
  if (/unconfirmed/i.test(o.username)) {
    o.sends.push(attempt("unconfirmed", "timeout"))
    o.status = "DELIVERY_UNCONFIRMED"
    alert("delivery.unconfirmed", o, null, { delivery: { errorCode: "timeout", pauseReason: null, staffName: null } })
  } else if (/notfound/i.test(o.username)) {
    o.sends.push(attempt("failed", "username_not_found"))
    o.status = "REFUND_PENDING"
    o.deliveryProblem = { reason: "username_not_found" }
  } else if (/onhold/i.test(o.username) && !o.retried) {
    o.sends.push(attempt("failed", "game_unavailable"), { ...attempt("failed", "popup_blocked"), n: o.sends.length + 2 })
    o.status = "DELIVERY_ON_HOLD"
  } else {
    o.sends.push(attempt("sent", null))
    o.status = "DELIVERED"
    o.txRef = `LL-${randomInt(10000, 99999)}`
    o.deliveredAt = now
  }
  o.events.push({ status: o.status, at: now })
}
const MOCK_ORDER_DEFAULTS = () => ({
  sends: [],
  txRef: null,
  deliveredAt: null,
  resolution: null,
  deliveryProblem: null,
  retried: false,
  refund: null,
})

function reconRun(at, extra = {}) {
  const day = new Date(at + 60 * MIN).toISOString().slice(0, 10)
  return {
    id: id("run_"),
    day,
    trigger: "schedule",
    scope: "daily",
    staffName: null,
    startedAt: iso(at),
    finishedAt: iso(at + 40_000),
    status: "completed",
    error: null,
    flutterwave: { count: 52, totalKobo: 73150000, totalPesewas: 55000 },
    matched: 49,
    missingHere: 1,
    amountMismatch: 1,
    missingAtFlutterwave: 1,
    stuck: { checked: 4, foundPaid: 1, notPaid: 3, failed: 0 },
    ...extra,
  }
}
const reconItem = (n, kind, extra) => ({
  id: `item_${n}`,
  kind,
  foundBy: "daily_compare",
  day: "2026-12-11",
  foundAt: iso(Date.now() - n * 60 * MIN),
  orderRef: `EK-RECON${n}`,
  orderStatus: "QUEUED",
  txRef: `EK-RECON${n}-1`,
  flutterwaveId: String(4829300 + n),
  flutterwaveStatus: "successful",
  flutterwaveKobo: 1465000,
  ourKobo: 1465000,
  currency: "NGN",
  channel: "card",
  email: `buyer${n}@example.com`,
  paidAt: iso(Date.now() - (n + 10) * 60 * MIN),
  action: "none",
  resolution: null,
  ...extra,
})
const recon = {
  runs: [
    reconRun(Date.now() - 2 * 60 * MIN, {
      scope: "stuck",
      flutterwave: { count: 0, totalKobo: 0, totalPesewas: 0 },
      matched: 0,
      amountMismatch: 0,
      missingAtFlutterwave: 0,
      stuck: { checked: 2, foundPaid: 1, notPaid: 1, failed: 0 },
    }),
    reconRun(Date.now() - 8 * 60 * MIN),
    reconRun(Date.now() - 32 * 60 * MIN, { status: "failed", error: "Flutterwave didn't answer", finishedAt: null }),
  ],
  items: [
    reconItem(1, "missing_here", { foundBy: "stuck_recheck", ourKobo: null, action: "recorded" }),
    reconItem(2, "amount_mismatch", { ourKobo: 1500000, orderStatus: "DELIVERED" }),
    reconItem(3, "missing_at_flutterwave", {
      flutterwaveStatus: null,
      flutterwaveId: null,
      flutterwaveKobo: null,
      currency: null,
      orderStatus: "FLAGGED_FOR_REVIEW",
      action: "held",
      channel: null,
    }),
    reconItem(4, "missing_here", {
      orderRef: null,
      orderStatus: null,
      txRef: "EK-Z9Z9Z9-1",
      ourKobo: null,
      resolution: {
        note: "No order with this ref: a test payment from setup. Refunded in Flutterwave.",
        staffName: "Ada O.",
        at: iso(Date.now() - 20 * 60 * MIN),
      },
    }),
  ],
}

// TOTP (RFC 6238), matching the codes authenticator apps produce.
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"
function b32encode(buf) {
  let bits = ""
  for (const b of buf) bits += b.toString(2).padStart(8, "0")
  return bits
    .match(/.{1,5}/g)
    .map((c) => B32[parseInt(c.padEnd(5, "0"), 2)])
    .join("")
}
function b32decode(s) {
  let bits = ""
  for (const c of s.replace(/\s/g, "")) bits += B32.indexOf(c).toString(2).padStart(5, "0")
  return Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)))
}
function totpAt(secret, step) {
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(step))
  const h = createHmac("sha1", b32decode(secret)).update(counter).digest()
  const o = h[h.length - 1] & 0xf
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0")
}
function matchTotp(secret, code, lastStep) {
  const now = Math.floor(Date.now() / 1000 / 30)
  for (let s = now - 1; s <= now + 1; s++) if (s !== lastStep && totpAt(secret, s) === code) return s
  return null
}

// HTTP helpers
function send(res, status, body) {
  if (status === 204) return res.writeHead(204).end()
  res.writeHead(status, { "content-type": "application/json" })
  res.end(JSON.stringify(body))
}
const ok = (res, status, data, message = "OK") => send(res, status, { success: true, status_code: status, message, data })
const fail = (res, status, error, extra = {}) => send(res, status, { success: false, status_code: status, message: error, error, ...extra })

async function readBody(req) {
  let raw = ""
  for await (const chunk of req) raw += chunk
  try {
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function customerFrom(req) {
  const token = req.headers.authorization?.replace(/^Bearer /, "")
  const s = token?.startsWith("ekc_") && customerSessions.get(token)
  return s && s.expiresAt > Date.now() ? { token, ...s } : null
}
function staffFrom(req) {
  const token = req.headers.authorization?.replace(/^Bearer /, "")
  const s = token?.startsWith("eks_") && staffSessions.get(token)
  const member = s && s.expiresAt > Date.now() && staff.get(s.staffId)
  return member && member.active ? { token, member } : null
}

const profileOut = (p) => p && { ...p }
const ORDER_FIELDS = [
  "ref",
  "packageId",
  "packageName",
  "units",
  "priceKobo",
  "feeKobo",
  "totalKobo",
  "currency",
  "username",
  "status",
  "createdAt",
  "expiresAt",
  "events",
  "paymentMethod",
  "paidKobo",
  "reviewReason",
  "lastAttemptFailed",
  "transfer",
  "deliveryProblem",
]
const orderOut = (o) => Object.fromEntries(ORDER_FIELDS.map((k) => [k, o[k]]))
function expire(o) {
  if (o.status === "AWAITING_PAYMENT" && Date.parse(o.expiresAt) <= Date.now()) {
    o.status = "EXPIRED"
    o.transfer = null
    o.events.push({ status: "EXPIRED", at: o.expiresAt })
  }
  return o
}
const staffOut = (m) => ({ id: m.id, name: m.name, email: m.email, role: m.role })
const hash = (s) => createHmac("sha256", "mock").update(s).digest("hex")

// Routes
async function route(req, res, url) {
  const p = url.pathname
  const m = req.method
  const body = m === "GET" ? {} : await readBody(req)

  if (p === "/health") return send(res, 200, { ok: true })

  // Test hooks
  if (p === "/hooks/paid-order" && m === "POST") {
    const flag = url.searchParams.get("flag")
    const outcome = url.searchParams.get("outcome")
    const pkg = PACKAGES[randomInt(PACKAGES.length)]
    const now = Date.now()
    const email = `customer${randomInt(100000)}@example.com`
    const paidKobo = flag === "underpaid" ? pkg.priceKobo - 50000 : pkg.priceKobo
    const o = {
      ref: newRef(),
      email,
      packageId: pkg.id,
      packageName: pkg.name,
      units: pkg.units,
      priceKobo: pkg.priceKobo,
      feeKobo: 0,
      totalKobo: pkg.priceKobo,
      currency: "NGN",
      exchangeRate: null,
      username: `${outcome ?? "player"}${randomInt(1000)}`,
      status: flag ? "FLAGGED_FOR_REVIEW" : "QUEUED",
      createdAt: iso(now),
      expiresAt: iso(now + 30 * MIN),
      events: [
        { status: "CREATED", at: iso(now) },
        { status: "PAID", at: iso(now) },
        { status: flag ? "FLAGGED_FOR_REVIEW" : "QUEUED", at: iso(now) },
      ],
      paymentMethod: "card",
      paidKobo,
      reviewReason: flag || null,
      lastAttemptFailed: false,
      transfer: null,
      attempts: 1,
      linkTokens: [],
      notes: [],
      paidAt: iso(now),
      ...MOCK_ORDER_DEFAULTS(),
    }
    if (flag === "wrong_currency") {
      Object.assign(o, { status: "AWAITING_PAYMENT", events: o.events.slice(0, 1), paidKobo: null, reviewReason: null })
      o.wrongPayment = { amountKobo: 4500, currency: "USD" }
      orders.set(o.ref, o)
      return send(res, 200, { paid: [o.ref] })
    }
    orders.set(o.ref, o)
    if (flag) alert("order.flagged", o)
    else startDelivery(o)
    return send(res, 200, { paid: [o.ref] })
  }
  if (p === "/hooks/pay" && m === "POST") {
    const o = orders.get(String(url.searchParams.get("ref")).toUpperCase())
    if (!o) return fail(res, 404, "not_found")
    const now = Date.now()
    Object.assign(o, {
      paidKobo: o.totalKobo,
      paymentMethod: o.currency === "GHS" ? "mobile_money" : "card",
      status: "QUEUED",
      lastAttemptFailed: false,
      transfer: null,
      paidAt: iso(now),
    })
    o.events.push({ status: "PAID", at: iso(now) }, { status: "QUEUED", at: iso(now) })
    startDelivery(o)
    return send(res, 200, { paid: o.ref })
  }
  if (p === "/hooks/game-session" && m === "POST") {
    const needsHuman = url.searchParams.get("needsHuman") === "true"
    Object.assign(gameSession, { needsHuman, lastError: needsHuman ? "The game asked for a CAPTCHA" : null })
    const pause = { reason: "The game asked for a CAPTCHA at sign-in", by: "system", staffName: null, at: iso(Date.now()) }
    Object.assign(deliveryState, needsHuman ? { state: "paused", pause } : { state: "running", pause: null })
    return send(res, 200, gameSession)
  }
  if (p === "/hooks/delivery-stalled" && m === "POST") {
    const reason = url.searchParams.get("reason")
    const silent = reason === "worker_silent"
    const lastSeenAt = silent ? iso(Date.now() - 45 * MIN) : null
    const refundedOrders = silent ? null : Number(url.searchParams.get("refunded") ?? 1)
    alert("delivery.stalled", null, reason, { delivery: { lastSeenAt, refundedOrders } })
    return send(res, 200, { reason })
  }
  if (p === "/hooks/login-code" && m === "GET") {
    const code = emailState.get(String(url.searchParams.get("email")).toLowerCase())?.lastCode
    return code ? send(res, 200, { code }) : fail(res, 404, "not_found")
  }
  if (p === "/hooks/staff" && m === "POST") {
    const role = url.searchParams.get("role") ?? "admin"
    const member = {
      id: id("st_"),
      name: `Test ${role}`,
      email: `e2e-${role}-${randomBytes(3).toString("hex")}@ekocash.test`,
      role,
      password: randomBytes(12).toString("base64url"),
      totp: null,
      pendingTotp: null,
      backup: [],
      active: true,
      lastStep: null,
      codeFails: 0,
      codeLockedUntil: 0,
      pwFails: 0,
      pwLockedUntil: 0,
    }
    staff.set(member.id, member)
    return send(res, 200, { email: member.email, password: member.password })
  }

  if (!p.startsWith("/api/v1/")) return fail(res, 404, "not_found")
  if (KEY && req.headers["x-frontend-key"] !== KEY) return fail(res, 403, "forbidden_client")
  const api = p.slice("/api/v1".length)
  let match

  // Customer codes
  if (api === "/auth/customer/login-codes" && m === "POST") {
    const email = String(body.email ?? "")
      .trim()
      .toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(res, 422, "invalid_email")
    const st = emailState.get(email) ?? { lastSentAt: 0, attempts: 0, lockedUntil: 0 }
    if (Date.now() - st.lastSentAt < MIN)
      return fail(res, 429, "too_soon", { retryInSeconds: Math.ceil((st.lastSentAt + MIN - Date.now()) / 1000) })
    const code = String(randomInt(0, 1_000_000)).padStart(6, "0")
    const loginId = id("lg_")
    const now = Date.now()
    logins.set(loginId, { email, codeHash: hash(code), sentAt: now, expiresAt: now + 10 * MIN, done: false })
    emailState.set(email, { ...st, lastSentAt: now, latestLoginId: loginId, lastCode: code })
    console.log(`[mock] code for ${email}: ${code}`)
    return ok(res, 201, { loginId, resendAt: iso(now + MIN), expiresAt: iso(now + 10 * MIN), serverNow: iso(now) }, "Login code sent")
  }
  if ((match = api.match(/^\/auth\/customer\/login-codes\/([^/]+)(\/resend|\/verify)?$/))) {
    const login = logins.get(match[1])
    const st = login && emailState.get(login.email)
    if (!login || login.done || st.latestLoginId !== match[1] || Date.now() - login.sentAt > 60 * MIN) return fail(res, 404, "not_found")
    if (!match[2] && m === "GET") {
      return ok(res, 200, {
        email: login.email,
        resendAt: iso(st.lastSentAt + MIN),
        serverNow: iso(Date.now()),
        lockedUntil: st.lockedUntil > Date.now() ? iso(st.lockedUntil) : null,
      })
    }
    if (match[2] === "/resend" && m === "POST") {
      if (Date.now() - st.lastSentAt < MIN)
        return fail(res, 429, "too_soon", { retryInSeconds: Math.ceil((st.lastSentAt + MIN - Date.now()) / 1000) })
      const code = String(randomInt(0, 1_000_000)).padStart(6, "0")
      const now = Date.now()
      Object.assign(login, { codeHash: hash(code), sentAt: now, expiresAt: now + 10 * MIN })
      Object.assign(st, { lastSentAt: now, lastCode: code })
      return ok(res, 200, { resendAt: iso(now + MIN), serverNow: iso(now) })
    }
    if (match[2] === "/verify" && m === "POST") {
      if (st.lockedUntil > Date.now()) return fail(res, 423, "locked", { retryInMinutes: Math.ceil((st.lockedUntil - Date.now()) / MIN) })
      if (Date.now() > login.expiresAt) return fail(res, 410, "expired")
      if (hash(String(body.code ?? "")) !== login.codeHash) {
        st.attempts += 1
        if (st.attempts >= 5) {
          Object.assign(st, { attempts: 0, lockedUntil: Date.now() + 15 * MIN })
          return fail(res, 423, "locked", { retryInMinutes: 15 })
        }
        return fail(res, 401, "wrong_code", { attemptsLeft: 5 - st.attempts })
      }
      login.done = true
      st.attempts = 0
      if (!customers.has(login.email)) customers.set(login.email, { profile: null, usernames: [] })
      const token = id("ekc_")
      const expiresAt = Date.now() + 30 * 24 * 60 * MIN
      customerSessions.set(token, { email: login.email, expiresAt })
      return ok(res, 200, { token, expiresAt: iso(expiresAt), profileComplete: Boolean(customers.get(login.email).profile) })
    }
  }
  if (api === "/auth/customer/google/exchange" && m === "POST") return fail(res, 400, "invalid_ticket")

  // Customer session and profile
  if (api === "/auth/customer/session") {
    const s = customerFrom(req)
    if (m === "DELETE") {
      if (s) customerSessions.delete(s.token)
      return send(res, 204)
    }
    if (!s) return fail(res, 401, "unauthorized")
    return ok(res, 200, { email: s.email, profileComplete: Boolean(customers.get(s.email)?.profile), expiresAt: iso(s.expiresAt) })
  }
  if (api === "/auth/customer/sessions/revoke-all" && m === "POST") {
    const s = customerFrom(req)
    if (!s) return fail(res, 401, "unauthorized")
    for (const [t, v] of customerSessions) if (v.email === s.email) customerSessions.delete(t)
    return send(res, 204)
  }
  if (api.startsWith("/me")) {
    const s = customerFrom(req)
    if (!s) return fail(res, 401, "unauthorized")
    const c = customers.get(s.email)
    if (api === "/me" && m === "GET") return ok(res, 200, { email: s.email, profile: profileOut(c.profile) })
    if (api === "/me/profile" && m === "POST") {
      if (c.profile) return fail(res, 409, "already_complete")
      const fields = {}
      if (body.confirmedAdult !== true) fields.confirmedAdult = "required"
      if (body.acceptedTerms !== true) fields.acceptedTerms = "required"
      const phone = body.phone ? mockPhone(body.phone) : null
      if (phone === undefined) fields.phone = "invalid"
      const country = body.country ?? "NG"
      if (!["NG", "GH"].includes(country)) fields.country = "invalid"
      if (Object.keys(fields).length) return fail(res, 422, "validation_failed", { fields })
      const now = iso(Date.now())
      c.profile = { confirmedAdultAt: now, acceptedTermsAt: now, phone, country, marketingOptIn: false, deletionRequestedAt: null }
      const first = String(body.firstUsername ?? "")
        .trim()
        .replace(/^@+/, "")
      if (first) c.usernames.push({ id: id("un_"), username: first, label: null, isDefault: true, createdAt: now })
      return ok(res, 201, { profile: profileOut(c.profile) })
    }
    if (api === "/me" && m === "PATCH") {
      const phone = body.phone ? mockPhone(body.phone) : null
      if ("phone" in body && phone === undefined) return fail(res, 422, "validation_failed", { fields: { phone: "invalid" } })
      if ("country" in body && !["NG", "GH"].includes(body.country)) {
        return fail(res, 422, "validation_failed", { fields: { country: "invalid" } })
      }
      if ("phone" in body) c.profile.phone = phone
      if ("country" in body) c.profile.country = body.country
      if ("marketingOptIn" in body) c.profile.marketingOptIn = Boolean(body.marketingOptIn)
      return ok(res, 200, { email: s.email, profile: profileOut(c.profile) })
    }
    if (api === "/me/deletion-request" && m === "POST") {
      c.profile.deletionRequestedAt ??= iso(Date.now())
      return ok(res, 200, { deletionRequestedAt: c.profile.deletionRequestedAt })
    }
    if (api === "/me/export" && m === "GET") {
      const mine = [...orders.values()].filter((o) => o.email === s.email).map(orderOut)
      return ok(res, 200, {
        exportedAt: iso(Date.now()),
        email: s.email,
        createdAt: iso(Date.now()),
        profile: profileOut(c.profile),
        acceptedTermsVersion: "2026-12",
        savedUsernames: c.usernames,
        orders: mine,
      })
    }
    if (api === "/me/usernames" && m === "GET") return ok(res, 200, { usernames: c.usernames })
    if (api === "/me/usernames" && m === "POST") {
      const username = String(body.username ?? "")
        .trim()
        .replace(/^@+/, "")
      if (!/^[A-Za-z0-9._-]{3,32}$/.test(username)) return fail(res, 422, "validation_failed", { fields: { username: "invalid" } })
      if (c.usernames.some((u) => u.username.toLowerCase() === username.toLowerCase())) return fail(res, 409, "duplicate")
      if (c.usernames.length >= 10) return fail(res, 409, "limit_reached")
      const item = { id: id("un_"), username, label: body.label ?? null, isDefault: c.usernames.length === 0, createdAt: iso(Date.now()) }
      c.usernames.push(item)
      return ok(res, 201, item)
    }
    let um
    if ((um = api.match(/^\/me\/usernames\/([^/]+)(\/default)?$/))) {
      const item = c.usernames.find((u) => u.id === um[1])
      if (!item) return fail(res, 404, "not_found")
      if (um[2] && m === "POST") {
        for (const u of c.usernames) u.isDefault = u === item
        return ok(res, 200, item)
      }
      if (m === "DELETE") {
        c.usernames = c.usernames.filter((u) => u !== item)
        if (item.isDefault && c.usernames[0]) c.usernames[0].isDefault = true
        return send(res, 204)
      }
    }
    if (api.startsWith("/me/orders") && m === "GET") {
      const filter = url.searchParams.get("filter") ?? "all"
      const page = Number(url.searchParams.get("page") ?? 1)
      const FINAL = ["DELIVERED", "REFUNDED", "EXPIRED", "PAYMENT_FAILED", "DELIVERY_FAILED"]
      const keep = {
        all: () => true,
        active: (o) => !FINAL.includes(o.status),
        delivered: (o) => o.status === "DELIVERED",
        refunds: (o) => ["REFUND_PENDING", "REFUNDED"].includes(o.status),
      }[filter]
      if (!keep || !(page >= 1)) return fail(res, 422, "validation_failed")
      const mine = [...orders.values()]
        .filter((o) => o.email === s.email)
        .map(expire)
        .filter(keep)
        .reverse()
      const pageCount = Math.max(1, Math.ceil(mine.length / 20))
      return ok(res, 200, {
        orders: mine.slice((page - 1) * 20, page * 20).map((o) => ({ ...orderOut(o), transfer: undefined })),
        total: mine.length,
        page,
        pageCount,
      })
    }
    if (api.startsWith("/me/order-limits") && m === "GET") {
      if (!PACKAGES.some((x) => x.id === url.searchParams.get("packageId"))) return fail(res, 404, "not_found")
      const currency = url.searchParams.get("currency") ?? "NGN"
      if (!["NGN", "GHS"].includes(currency)) return fail(res, 422, "validation_failed", { fields: { currency: "invalid" } })
      const pkg = PACKAGES.find((x) => x.id === url.searchParams.get("packageId"))
      const over = perOrderOver(currency === "GHS" ? cediPrice(pkg.priceKobo) : pkg.priceKobo, currency)
      return ok(res, 200, over ? { status: "over", ...over } : { status: "ok", currency })
    }
  }

  // Settings and support
  if (api === "/settings" && m === "GET") return ok(res, 200, publicSettings())
  if (api === "/status" && m === "GET")
    return ok(res, 200, { delivery: deliveryState.state, someSoldOut: PACKAGES.some((x) => x.active !== false && !x.available) })
  if (api === "/support/messages" && m === "POST") {
    if (String(body.message ?? "").trim().length < 10) return fail(res, 422, "validation_failed", { fields: { message: "too_short" } })
    const ticketId = `T-${randomInt(100000, 999999)}`
    const orderRef = /^EK-[A-Z0-9]{6}$/.test(String(body.orderRef ?? "")) ? body.orderRef : null
    alert("support.message", null, null, { support: { ticketId, topic: body.topic ?? "Other", orderRef } })
    return ok(res, 201, { ticketId })
  }

  // Packages and orders
  if (api === "/packages" && m === "GET") return ok(res, 200, { packages: PACKAGES.filter((x) => x.active !== false).map(packageOut) })
  if (api === "/orders/track-link" && m === "POST") return send(res, 202)
  if (api === "/orders" && m === "POST") {
    const s = customerFrom(req)
    if (!s) return fail(res, 401, "unauthorized")
    if (!customers.get(s.email)?.profile) return fail(res, 403, "profile_incomplete")
    const key = req.headers["idempotency-key"]
    const bodyKey = JSON.stringify(body)
    if (key && idempotency.has(key)) {
      const seen = idempotency.get(key)
      return seen.body === bodyKey ? ok(res, 201, { order: orderOut(orders.get(seen.ref)) }) : fail(res, 409, "idempotency_conflict")
    }
    const username = String(body.username ?? "")
      .trim()
      .replace(/^@+/, "")
    if (!/^[A-Za-z0-9._-]{3,32}$/.test(username)) return fail(res, 422, "validation_failed", { fields: { username: "invalid" } })
    const pkg = PACKAGES.find((x) => x.id === body.packageId && x.available)
    if (!pkg) return fail(res, 409, "package_unavailable")
    const currency = body.currency ?? (customers.get(s.email).profile.country === "GH" ? "GHS" : "NGN")
    if (!["NGN", "GHS"].includes(currency)) return fail(res, 422, "validation_failed", { fields: { currency: "invalid" } })
    if (currency === "GHS" && !settings.ghsRate) return fail(res, 409, "currency_unavailable")
    const price = currency === "GHS" ? cediPrice(pkg.priceKobo) : pkg.priceKobo
    const over = perOrderOver(price, currency)
    if (over) return fail(res, 409, "limit_exceeded", over)
    const now = Date.now()
    const o = {
      ref: newRef(),
      email: s.email,
      packageId: pkg.id,
      packageName: pkg.name,
      units: pkg.units,
      priceKobo: price,
      feeKobo: 0,
      totalKobo: price,
      currency,
      exchangeRate: currency === "GHS" ? settings.ghsRate : null,
      username,
      status: "AWAITING_PAYMENT",
      createdAt: iso(now),
      expiresAt: iso(now + 30 * MIN),
      events: [{ status: "CREATED", at: iso(now) }],
      paymentMethod: null,
      paidKobo: null,
      reviewReason: null,
      lastAttemptFailed: false,
      transfer: null,
      attempts: 0,
      linkTokens: [],
      ...MOCK_ORDER_DEFAULTS(),
    }
    orders.set(o.ref, o)
    if (key) idempotency.set(key, { body: bodyKey, ref: o.ref })
    return ok(res, 201, { order: orderOut(o) })
  }
  let om
  if ((om = api.match(/^\/orders\/([^/]+)(\/cancel|\/payment-attempts|\/bank-transfer)?$/))) {
    const o = orders.get(decodeURIComponent(om[1]).toUpperCase())
    const s = customerFrom(req)
    const link = url.searchParams.get("t")
    if (!om[2] && m === "GET" && link) {
      return o && o.linkTokens.includes(link) ? ok(res, 200, { ...orderOut(expire(o)), transfer: null }) : fail(res, 404, "not_found")
    }
    if (!s) return fail(res, 401, "unauthorized")
    if (!o || o.email !== s.email) return fail(res, 404, "not_found")
    expire(o)
    if (!om[2] && m === "GET") return ok(res, 200, orderOut(o))
    if (om[2] === "/cancel" && m === "POST") {
      if (o.status !== "AWAITING_PAYMENT" || o.transfer) return fail(res, 409, "not_cancellable")
      o.status = "EXPIRED"
      o.events.push({ status: "EXPIRED", at: iso(Date.now()) })
      return ok(res, 200, { order: orderOut(o) })
    }
    if (o.status !== "AWAITING_PAYMENT") return fail(res, 409, "not_payable")
    if (om[2] === "/payment-attempts" && m === "POST") {
      o.attempts += 1
      o.lastAttemptFailed = false
      const cedis = o.currency === "GHS"
      return ok(res, 201, {
        txRef: `${o.ref}-${o.attempts}`,
        amountKobo: o.totalKobo,
        currency: o.currency,
        paymentOptions: cedis ? "mobilemoneyghana, card" : "card, ussd",
        customerEmail: o.email,
      })
    }
    if (om[2] === "/bank-transfer" && m === "POST") {
      if (o.currency === "GHS") return fail(res, 409, "method_unavailable")
      o.transfer ??= {
        accountNumber: String(randomInt(1e9, 9999999999)),
        bankName: "WEMA BANK",
        accountName: null,
        amountKobo: o.totalKobo,
        expiresAt: o.expiresAt,
      }
      return ok(res, 200, o.transfer)
    }
  }

  // Staff sign-in
  if (api === "/auth/staff/sign-ins" && m === "POST") {
    const member = [...staff.values()].find((s) => s.email === String(body.email ?? "").toLowerCase())
    if (member?.pwLockedUntil > Date.now())
      return fail(res, 423, "locked", { retryInMinutes: Math.ceil((member.pwLockedUntil - Date.now()) / MIN) })
    if (!member || !member.active || member.password !== body.password) {
      if (member) {
        member.pwFails += 1
        if (member.pwFails >= 5) {
          Object.assign(member, { pwFails: 0, pwLockedUntil: Date.now() + 15 * MIN })
          alert("staff.locked", null, "password", { staff: { id: member.id, name: member.name } })
        }
      }
      return fail(res, 401, "wrong_credentials")
    }
    member.pwFails = 0
    const signInId = id("si_")
    const expiresAt = Date.now() + 10 * MIN
    signIns.set(signInId, { staffId: member.id, expiresAt, setupConfirmed: false, done: false })
    return ok(res, 201, { signInId, expiresAt: iso(expiresAt), secondStep: member.totp ? "code" : "setup" })
  }
  if ((match = api.match(/^\/auth\/staff\/sign-ins\/([^/]+)\/(setup|complete|verify)$/))) {
    const si = signIns.get(match[1])
    const member = si && staff.get(si.staffId)
    if (!si || si.done || si.expiresAt < Date.now() || !member) return fail(res, 410, "expired")
    const codeFail = () => {
      member.codeFails += 1
      if (member.codeFails >= 5) {
        Object.assign(member, { codeFails: 0, codeLockedUntil: Date.now() + 15 * MIN })
        alert("staff.locked", null, "code", { staff: { id: member.id, name: member.name } })
        return fail(res, 423, "locked", { retryInMinutes: 15 })
      }
      return fail(res, 401, "wrong_code", { attemptsLeft: 5 - member.codeFails })
    }
    const signIn = () => {
      si.done = true
      member.codeFails = 0
      const token = id("eks_")
      const expiresAt = Date.now() + 12 * 60 * MIN
      staffSessions.set(token, { staffId: member.id, expiresAt })
      return { token, expiresAt: iso(expiresAt), staff: staffOut(member) }
    }
    if (member.codeLockedUntil > Date.now() && m === "POST" && match[2] !== "complete") {
      return fail(res, 423, "locked", { retryInMinutes: Math.ceil((member.codeLockedUntil - Date.now()) / MIN) })
    }
    if (match[2] === "setup" && m === "GET") {
      if (member.totp) return fail(res, 410, "expired")
      member.pendingTotp ??= b32encode(randomBytes(20))
      return ok(res, 200, {
        otpauthUri: `otpauth://totp/Ekocash%20Admin:${encodeURIComponent(member.email)}?secret=${member.pendingTotp}&issuer=Ekocash%20Admin&algorithm=SHA1&digits=6&period=30`,
        secret: member.pendingTotp.match(/.{1,4}/g).join(" "),
        email: member.email,
      })
    }
    if (match[2] === "setup" && m === "POST") {
      if (member.totp || !member.pendingTotp) return fail(res, 410, "expired")
      const step = matchTotp(member.pendingTotp, String(body.code ?? ""), null)
      if (step === null) return codeFail()
      const codes = Array.from(
        { length: 10 },
        () => `${randomBytes(3).toString("hex").slice(0, 5)}-${randomBytes(3).toString("hex").slice(0, 5)}`
      )
      Object.assign(member, {
        totp: member.pendingTotp,
        pendingTotp: null,
        lastStep: step,
        backup: codes.map((c) => c.replace("-", "")),
        codeFails: 0,
      })
      si.setupConfirmed = true
      return ok(res, 200, { backupCodes: codes })
    }
    if (match[2] === "complete" && m === "POST") {
      if (!si.setupConfirmed) return fail(res, 410, "expired")
      return ok(res, 200, signIn())
    }
    if (match[2] === "verify" && m === "POST") {
      if (!member.totp) return fail(res, 410, "expired")
      if (body.method === "backup") {
        const c = String(body.code ?? "")
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "")
        const i = member.backup.indexOf(c)
        if (i < 0) return codeFail()
        member.backup.splice(i, 1)
      } else {
        const step = matchTotp(member.totp, String(body.code ?? ""), member.lastStep)
        if (step === null) return codeFail()
        member.lastStep = step
      }
      return ok(res, 200, { ...signIn(), backupCodesLeft: member.backup.length })
    }
  }
  if (api === "/auth/staff/me" && m === "GET") {
    const s = staffFrom(req)
    return s ? ok(res, 200, staffOut(s.member)) : fail(res, 401, "unauthorized")
  }
  if (api === "/auth/staff/session" && m === "DELETE") {
    const s = staffFrom(req)
    if (s) staffSessions.delete(s.token)
    return send(res, 204)
  }

  // Operations: only the parts the console's tests use.
  if (api.startsWith("/admin/")) {
    const s = staffFrom(req)
    if (!s) return fail(res, 401, "unauthorized")
    const me = s.member
    const admin = me.role === "admin"

    // Staff alerts, without event replay or real pushes.
    if (api === "/admin/events" && m === "GET") {
      if (me.role === "reporting") return fail(res, 403, "forbidden")
      res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform" })
      res.write(": ping\n\n")
      const stream = { res, role: me.role }
      alertStreams.add(stream)
      const ping = setInterval(() => res.write(": ping\n\n"), 20_000)
      const end = setTimeout(() => res.end(), 5 * MIN)
      req.on("close", () => {
        clearInterval(ping)
        clearTimeout(end)
        alertStreams.delete(stream)
      })
      return
    }
    if (api === "/admin/push/config" && m === "GET") return ok(res, 200, { vapidPublicKey: MOCK_VAPID_PUBLIC_KEY })
    if (api === "/admin/push/subscriptions") {
      if (m === "PUT" && me.role === "reporting") return fail(res, 403, "forbidden")
      if (!String(body.endpoint ?? "").startsWith("https://"))
        return fail(res, 422, "validation_failed", { fields: { endpoint: "not_allowed" } })
      if (m === "PUT") {
        if (body.replaces) pushDevices.delete(body.replaces)
        pushDevices.set(body.endpoint, me.id)
        return ok(res, 200, { vapidPublicKey: MOCK_VAPID_PUBLIC_KEY })
      }
      if (m === "DELETE") {
        if (pushDevices.get(body.endpoint) === me.id) pushDevices.delete(body.endpoint)
        return send(res, 204)
      }
    }
    if (api === "/admin/push/test" && m === "POST") {
      return ok(res, 202, { devices: [...pushDevices.values()].filter((id) => id === me.id).length })
    }
    if (me.role === "reporting") return fail(res, 403, "forbidden")
    const opsOrder = (ref) => orders.get(decodeURIComponent(ref).toUpperCase())
    const adminOut = (o) => ({
      ...orderOut(o),
      exchangeRate: o.exchangeRate,
      email: o.email,
      phone: null,
      customer: { paidOrders: 1, totalOrders: 1, firstOrder: true },
      // A payment in the wrong currency is recorded as it came in, and leaves the order unpaid.
      payment:
        o.paidKobo || o.wrongPayment
          ? {
              gatewayRef: "52056237",
              channel: o.paymentMethod ?? "card",
              amountKobo: o.wrongPayment?.amountKobo ?? o.paidKobo,
              currency: o.wrongPayment?.currency ?? o.currency,
              verifiedAt: o.paidAt,
              rawEvent: {},
            }
          : null,
      delivery:
        o.sends.length || o.resolution
          ? { floatAccount: "Main", txRef: o.txRef, deliveredAt: o.deliveredAt, attempts: o.sends, resolution: o.resolution }
          : null,
      refund: o.refund,
      dispute: null,
      evidence: [],
      notes: o.notes ?? [],
      audit: [],
      actions: {
        approve: o.status === "FLAGGED_FOR_REVIEW",
        refund: o.status === "DELIVERY_ON_HOLD",
        dispute: false,
        note: true,
        retryDelivery: o.status === "DELIVERY_ON_HOLD",
      },
    })
    if (api.startsWith("/admin/orders") && m === "GET" && (api === "/admin/orders" || api === "/admin/orders/")) {
      const currency = url.searchParams.get("currency")
      const list = [...orders.values()].filter((o) => !currency || currency === "all" || o.currency === currency).reverse()
      return ok(res, 200, {
        orders: list.map((o) => ({
          ref: o.ref,
          createdAt: o.createdAt,
          email: o.email,
          username: o.username,
          packageName: o.packageName,
          units: o.units,
          totalKobo: o.totalKobo,
          currency: o.currency,
          status: o.status,
          paymentMethod: o.paymentMethod,
          attempts: o.sends.length,
        })),
        total: list.length,
        page: 1,
        pageCount: 1,
      })
    }
    let om2
    if ((om2 = api.match(/^\/admin\/orders\/([^/]+)(\/approve|\/refund)?$/))) {
      const o = opsOrder(om2[1])
      if (!o) return fail(res, 404, "not_found")
      if (!om2[2] && m === "GET") return ok(res, 200, adminOut(o))
      if (om2[2] === "/approve" && m === "POST") {
        if (o.status !== "FLAGGED_FOR_REVIEW") return fail(res, 409, "not_allowed")
        o.status = "QUEUED"
        o.reviewReason = null
        o.events.push({ status: "QUEUED", at: iso(Date.now()) })
        startDelivery(o)
        return ok(res, 200, adminOut(o))
      }
      if (om2[2] === "/refund" && m === "POST") {
        if (o.status !== "DELIVERY_ON_HOLD") return fail(res, 409, "not_allowed")
        const now = iso(Date.now())
        const reason = String(body.reason ?? "").trim()
        if (!reason) return fail(res, 422, "validation_failed", { fields: { reason: "required" } })
        Object.assign(o, { status: "REFUND_PENDING", deliveryProblem: { reason: "other" } })
        o.refund = {
          amountKobo: o.paidKobo,
          reason,
          staffName: me.name,
          requestedAt: now,
          gatewayRef: null,
          completedAt: null,
          error: null,
        }
        o.events.push({ status: "REFUND_PENDING", at: now })
        return ok(res, 200, adminOut(o))
      }
    }
    // Automatic delivery: state, controls, the deliveries list and decisions on unconfirmed sends.
    if (api === "/admin/delivery" && m === "GET") {
      const all = [...orders.values()]
      return ok(res, 200, {
        ...deliveryState,
        dryRun: false,
        health: { ok: true, checkedAt: iso(Date.now()), message: null },
        lastHour: { attempts: all.reduce((n, o) => n + o.sends.length, 0), successRate: null, unconfirmedRate: null },
        accounts: [{ id: "fa_main", label: "Main", sendsToday: all.filter((o) => o.status === "DELIVERED").length }],
        unconfirmed: all.filter((o) => o.status === "DELIVERY_UNCONFIRMED").length,
        onHold: all.filter((o) => o.status === "DELIVERY_ON_HOLD").length,
        gameSession,
      })
    }
    const png = () => res.writeHead(200, { "content-type": "image/png", "cache-control": "private, no-store" }).end(SCREENSHOT)
    if (api === "/admin/delivery/popups" && m === "GET") {
      const page = Number(url.searchParams.get("page") ?? 1)
      return ok(res, 200, { items: page === 1 ? popups : [], page, pageSize: 25, total: popups.length })
    }
    let popupMatch
    if ((popupMatch = api.match(/^\/admin\/delivery\/popups\/([^/]+)\/screenshot$/)) && m === "GET")
      return popups.some((x) => x.id === popupMatch[1] && x.hasScreenshot) ? png() : fail(res, 404, "not_found")
    if (api === "/admin/delivery/popup-rules" && m === "GET")
      return ok(
        res,
        200,
        [...popupRules.values()].sort((a, b) => a.name.localeCompare(b.name))
      )
    if ((popupMatch = api.match(/^\/admin\/delivery\/popup-rules(?:\/([^/]+))?$/))) {
      const saved = popupMatch[1] && popupRules.get(popupMatch[1])
      if (popupMatch[1] && !saved) return fail(res, 404, "not_found")
      if (m === "DELETE" && saved) {
        popupRules.delete(saved.id)
        return ok(res, 200, null)
      }
      if (m === (saved ? "PUT" : "POST")) {
        const rule = body.rule ?? {}
        const problem = ruleProblem(rule, saved?.id)
        if (problem) {
          const [field, why] = problem
          return why
            ? fail(res, 422, "validation_failed", { fields: { [field]: "invalid" }, reason: `${field}: ${why}` })
            : fail(res, 422, "validation_failed", { fields: { [field]: "taken" } })
        }
        const row = {
          id: saved?.id ?? id("rule_"),
          name: rule.name,
          rule,
          active: body.active ?? true,
          updatedByName: me.name,
          updatedAt: iso(Date.now()),
        }
        popupRules.set(row.id, row)
        return ok(res, saved ? 200 : 201, row)
      }
    }
    if (api === "/admin/delivery/pause" && m === "POST") {
      if (deliveryState.state === "paused") return fail(res, 409, "already_paused")
      const reason = body.reason ? String(body.reason).trim().slice(0, 200) : null
      Object.assign(deliveryState, { state: "paused", pause: { reason, by: "staff", staffName: me.name, at: iso(Date.now()) } })
      return ok(res, 200, deliveryState)
    }
    if (api === "/admin/delivery/resume" && m === "POST") {
      if (deliveryState.state === "running") return fail(res, 409, "already_running")
      if (String(body.reason ?? "").trim().length < 10) return fail(res, 422, "validation_failed", { fields: { reason: "too_short" } })
      Object.assign(deliveryState, { state: "running", pause: null })
      for (const o of orders.values()) startDelivery(o)
      return ok(res, 200, deliveryState)
    }
    if (api === "/admin/deliveries" && m === "GET") {
      const tab = ["unconfirmed", "on_hold", "failed", "delivered"].includes(url.searchParams.get("tab"))
        ? url.searchParams.get("tab")
        : "unconfirmed"
      const OUTCOMES = {
        DELIVERY_UNCONFIRMED: "unconfirmed",
        DELIVERY_ON_HOLD: "on_hold",
        REFUND_PENDING: "refund_pending",
        REFUNDED: "refunded",
        DELIVERY_FAILED: "failed",
        DELIVERED: "delivered",
      }
      const TAB_OF = {
        unconfirmed: "unconfirmed",
        on_hold: "on_hold",
        refund_pending: "failed",
        refunded: "failed",
        failed: "failed",
        delivered: "delivered",
      }
      const rows = [...orders.values()]
        .filter((o) => o.sends.length && OUTCOMES[o.status])
        .map((o) => {
          const last = o.sends[o.sends.length - 1]
          return {
            ref: o.ref,
            username: o.username,
            units: o.units,
            attempts: o.sends.length,
            lastErrorCode: last.errorCode,
            outcome: OUTCOMES[o.status],
            at: o.deliveredAt ?? last.at,
            floatAccount: "Main",
            txRef: o.txRef,
          }
        })
      const inTab = (name) => rows.filter((r) => TAB_OF[r.outcome] === name).length
      const counts = { unconfirmed: inTab("unconfirmed"), onHold: inTab("on_hold"), failed: inTab("failed"), delivered: inTab("delivered") }
      const items = rows.filter((r) => TAB_OF[r.outcome] === tab).reverse()
      return ok(res, 200, { items, page: 1, pageSize: 50, total: items.length, counts })
    }
    let dm
    if ((dm = api.match(/^\/admin\/deliveries\/([^/]+)\/retry$/)) && m === "POST") {
      const o = opsOrder(dm[1])
      if (!o) return fail(res, 404, "not_found")
      if (o.status !== "DELIVERY_ON_HOLD") return fail(res, 409, "not_on_hold")
      Object.assign(o, { status: "DELIVERING", retried: true })
      o.events.push({ status: "DELIVERING", at: iso(Date.now()) })
      setTimeout(() => finishDelivery(o), 700)
      return ok(res, 200, adminOut(o))
    }
    if ((dm = api.match(/^\/admin\/deliveries\/([^/]+)\/attempts\/(\d+)\/screenshot$/)) && m === "GET") {
      const attempt = opsOrder(dm[1])?.sends.find((x) => x.n === Number(dm[2]))
      return attempt?.hasScreenshot ? png() : fail(res, 404, "not_found")
    }
    if ((dm = api.match(/^\/admin\/deliveries\/([^/]+)\/resolve$/)) && m === "POST") {
      const o = opsOrder(dm[1])
      if (!o) return fail(res, 404, "not_found")
      if (o.status !== "DELIVERY_UNCONFIRMED") return fail(res, 409, "not_unconfirmed")
      const now = iso(Date.now())
      if (body.result === "sent") {
        const txRef = String(body.txRef ?? "").trim()
        if (!txRef || txRef.length > 64) return fail(res, 422, "validation_failed", { fields: { txRef: txRef ? "too_long" : "required" } })
        Object.assign(o, { status: "DELIVERED", txRef, deliveredAt: now })
        o.resolution = { result: "sent", txRef, note: null, staffName: me.name, at: now, proofImageId: null }
      } else if (body.result === "not_sent") {
        const note = body.note ? String(body.note).trim().slice(0, 300) : null
        o.status = "DELIVERY_ON_HOLD"
        o.resolution = { result: "not_sent", txRef: null, note, staffName: me.name, at: now, proofImageId: null }
      } else return fail(res, 422, "validation_failed", { fields: { result: "invalid" } })
      o.events.push({ status: o.status, at: now })
      return ok(res, 200, adminOut(o))
    }
    if (!admin) return fail(res, 403, "forbidden")
    if (api === "/admin/review" && m === "GET") {
      const held = [...orders.values()].filter((o) => o.status === "FLAGGED_FOR_REVIEW")
      const items = held.map((o) => ({
        order: adminOut(o),
        heldAt: o.paidAt,
        reason: o.reviewReason,
        detail: `Paid ₦${(o.paidKobo / 100).toLocaleString("en-NG")}: ₦${((o.totalKobo - o.paidKobo) / 100).toLocaleString("en-NG")} short of the ₦${(o.totalKobo / 100).toLocaleString("en-NG")} total.`,
        history: { placed: 1, paid: 1, delivered: 0, refunded: 0, failed: 0, disputed: 0, firstSeen: o.createdAt },
        matches: [],
      }))
      return ok(res, 200, { items, count: items.length })
    }
    if (api === "/admin/settings" && m === "GET") return ok(res, 200, settings)
    let sm
    if ((sm = api.match(/^\/admin\/settings\/(limits|delivery|content)$/)) && m === "PUT") {
      if (sm[1] === "limits") {
        const { ghsRate, ...limits } = body
        const rate = ghsRate === null || ghsRate === undefined ? null : String(ghsRate)
        if (rate !== null && !(/^\d+(\.\d{1,4})?$/.test(rate) && Number(rate) >= 1 && Number(rate) <= 100_000)) {
          return fail(res, 422, "validation_failed", { fields: { ghsRate: "invalid" } })
        }
        settings.ghsRate = rate
        settings.limits = { ...settings.limits, ...limits }
      } else if (sm[1] === "delivery") {
        if (!body.retryScheduleSeconds?.length) return fail(res, 422, "validation_failed", { fields: { retryScheduleSeconds: "required" } })
        settings.delivery = { ...body, maxRetries: settings.delivery.maxRetries }
        settings.deliveryTimeText = body.deliveryTimeText
      } else Object.assign(settings, body)
      return ok(res, 200, settings)
    }
    const packageOut = (x) => ({ id: x.id, name: x.name, units: x.units, priceKobo: x.priceKobo, tag: x.tag, active: x.active !== false })
    const checkPackage = (input, partial) => {
      const fields = {}
      const name =
        input.name === undefined
          ? undefined
          : String(input.name ?? "")
              .trim()
              .replace(/\s+/g, " ")
      if (!partial || name !== undefined) {
        if (!name) fields.name = "required"
        else if (name.length > 30) fields.name = "too_long"
      }
      if (
        (!partial || input.units !== undefined) &&
        !(Number.isInteger(input.units) && input.units >= 1 && input.units <= 5_000_000_000_000)
      )
        fields.units = input.units == null ? "required" : "out_of_range"
      if (
        (!partial || input.priceKobo !== undefined) &&
        !(Number.isInteger(input.priceKobo) && input.priceKobo >= 1 && input.priceKobo <= 100_000_000)
      )
        fields.priceKobo = input.priceKobo == null ? "required" : "out_of_range"
      if (input.tag !== undefined && input.tag !== null && !["popular", "best-value"].includes(input.tag)) fields.tag = "invalid"
      return { fields, name }
    }
    const takeTag = (tag, id) => {
      if (tag) for (const x of PACKAGES) if (x.id !== id && x.tag === tag) x.tag = null
    }
    if (api === "/admin/packages" && m === "POST") {
      const { fields, name } = checkPackage(body, false)
      if (Object.keys(fields).length) return fail(res, 422, "validation_failed", { fields })
      if (PACKAGES.some((x) => x.name.toLowerCase() === name.toLowerCase())) return fail(res, 409, "duplicate_name")
      const base =
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || "package"
      let newId = base
      for (let n = 2; PACKAGES.some((x) => x.id === newId); n++) newId = `${base}-${n}`
      takeTag(body.tag, newId)
      const pkg = {
        id: newId,
        name,
        units: body.units,
        priceKobo: body.priceKobo,
        tag: body.tag ?? null,
        active: body.active ?? true,
        available: true,
      }
      PACKAGES.push(pkg)
      return ok(res, 201, packageOut(pkg))
    }
    let pm
    if ((pm = api.match(/^\/admin\/packages\/([^/]+)(\/move)?$/))) {
      const index = PACKAGES.findIndex((x) => x.id === decodeURIComponent(pm[1]))
      if (index === -1) return fail(res, 404, "not_found")
      const pkg = PACKAGES[index]
      if (pm[2] && m === "POST") {
        const to = body.direction === "up" ? index - 1 : index + 1
        if (to < 0 || to >= PACKAGES.length) return fail(res, 409, "cannot_move")
        ;[PACKAGES[index], PACKAGES[to]] = [PACKAGES[to], PACKAGES[index]]
        return ok(res, 200, { packages: PACKAGES.map(packageOut) })
      }
      if (!pm[2] && m === "PATCH") {
        const { fields, name } = checkPackage(body, true)
        if (Object.keys(fields).length) return fail(res, 422, "validation_failed", { fields })
        if (name && PACKAGES.some((x) => x !== pkg && x.name.toLowerCase() === name.toLowerCase())) return fail(res, 409, "duplicate_name")
        takeTag(body.tag, pkg.id)
        for (const key of ["units", "priceKobo", "tag", "active"]) if (body[key] !== undefined) pkg[key] = body[key]
        if (name) pkg.name = name
        return ok(res, 200, packageOut(pkg))
      }
    }
    if (api === "/admin/packages" && m === "GET") return ok(res, 200, { packages: PACKAGES.map(packageOut) })
    if (api === "/admin/refunds" && m === "GET") return ok(res, 200, { orders: [], counts: { pending: 0, refunded: 0, disputed: 0 } })
    if (api === "/admin/float" && m === "GET") return ok(res, 200, { accounts: [], lowFloatUnits: settings.delivery.lowFloatUnits })
    if (api.startsWith("/admin/reconciliation")) {
      if (!admin) return fail(res, 403, "forbidden")
      if (api === "/admin/reconciliation" && m === "GET") {
        const tab = url.searchParams.get("tab") === "resolved" ? "resolved" : "open"
        const open = recon.items.filter((i) => !i.resolution)
        return ok(res, 200, {
          running: false,
          runs: recon.runs,
          items: tab === "open" ? open : recon.items.filter((i) => i.resolution),
          counts: { open: open.length, resolved: recon.items.length - open.length },
          page: 1,
          pageCount: 1,
        })
      }
      if (api === "/admin/reconciliation/runs" && m === "POST") {
        recon.runs.unshift(
          reconRun(Date.now(), {
            trigger: "staff",
            staffName: me.name,
            matched: 3,
            flutterwave: { count: 3, totalKobo: 4500000, totalPesewas: 0 },
          })
        )
        return ok(res, 202, recon.runs[0])
      }
      const rm = api.match(/^\/admin\/reconciliation\/items\/([^/]+)\/resolve$/)
      if (rm && m === "POST") {
        const item = recon.items.find((i) => i.id === decodeURIComponent(rm[1]))
        if (!item) return fail(res, 404, "not_found")
        if (item.resolution) return fail(res, 409, "already_resolved")
        const note = String(body.note ?? "").trim()
        if (!note || note.length > 300) return fail(res, 422, "validation_failed", { fields: { note: note ? "too_long" : "required" } })
        item.resolution = { note, staffName: me.name, at: iso(Date.now()) }
        return ok(res, 200, item)
      }
    }
    if (api === "/admin/overview" && m === "GET") {
      const all = [...orders.values()]
      return ok(res, 200, {
        today: {
          paidOrders: all.filter((o) => o.paidKobo).length,
          revenueKobo: all.filter((o) => o.currency === "NGN").reduce((n, o) => n + (o.paidKobo ?? 0), 0),
          revenuePesewas: all.filter((o) => o.currency === "GHS").reduce((n, o) => n + (o.paidKobo ?? 0), 0),
          deliveredAuto: all.filter((o) => o.status === "DELIVERED" && !o.resolution).length,
          successRate: null,
          medianDeliveryMinutes: null,
        },
        needAttention: {
          unconfirmed: all.filter((o) => o.status === "DELIVERY_UNCONFIRMED").length,
          onHold: all.filter((o) => o.status === "DELIVERY_ON_HOLD").length,
          flagged: all.filter((o) => o.status === "FLAGGED_FOR_REVIEW").length,
          disputed: 0,
        },
        float: [],
        recentActivity: [],
      })
    }
  }

  // Staff management (enough for the console to load)
  if (api === "/staff" && m === "GET") {
    const s = staffFrom(req)
    if (!s) return fail(res, 401, "unauthorized")
    if (s.member.role !== "admin") return fail(res, 403, "forbidden")
    const list = [...staff.values()].map((x) => ({
      ...staffOut(x),
      active: x.active,
      twoFactorSetUp: Boolean(x.totp),
      lastLoginAt: null,
      createdAt: iso(Date.now()),
    }))
    return ok(res, 200, { staff: list.sort((a, b) => a.name.localeCompare(b.name)) })
  }
  if (api === "/staff/invites" && m === "GET") {
    const s = staffFrom(req)
    if (!s) return fail(res, 401, "unauthorized")
    return ok(res, 200, { invites: [] })
  }

  return fail(res, 404, "not_found")
}

createServer((req, res) => {
  route(req, res, new URL(req.url, `http://localhost:${PORT}`)).catch((error) => {
    console.error(error)
    fail(res, 500, "internal_error")
  })
}).listen(PORT, () => console.log(`[mock] backend on http://localhost:${PORT}`))
