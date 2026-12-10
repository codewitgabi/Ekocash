// A small stand-in for the backend's sign-in API, following auth.md: the
// response envelope, error codes, tokens and rules. For the end-to-end tests
// (pnpm test:e2e:mock) and for working on the frontend without the backend.
// Not the real thing: in memory, no email, no rate limits beyond the code rules.
//
//   node e2e/mock-backend.mjs            listens on :3999
//
// Test hooks (not part of auth.md): GET /hooks/login-code?email=, POST /hooks/staff?role=

import { createHmac, randomBytes, randomInt } from "node:crypto"
import { createServer } from "node:http"

const PORT = Number(process.env.MOCK_BACKEND_PORT ?? 3999)
const KEY = process.env.FRONTEND_API_KEY ?? ""
const MIN = 60_000

const id = (prefix) => `${prefix}${randomBytes(12).toString("hex")}`
const iso = (ms) => new Date(ms).toISOString()

// ── State ──────────────────────────────────────────────────────────────
const logins = new Map() // loginId → { email, codeHash, sentAt, expiresAt, done }
const emailState = new Map() // email → { lastSentAt, attempts, lockedUntil, latestLoginId, lastCode }
const customers = new Map() // email → { profile|null }
const customerSessions = new Map() // token → { email, expiresAt }
const staff = new Map() // id → { id, name, email, role, password, totp, pendingTotp, backup[], active, lastStep, codeFails, codeLockedUntil, pwFails, pwLockedUntil }
const signIns = new Map() // signInId → { staffId, expiresAt, setupConfirmed, done }
const staffSessions = new Map() // token → { staffId, expiresAt }

// ── TOTP ───────────────────────────────────────────────────────────────
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"
function b32encode(buf) {
  let bits = ""
  for (const b of buf) bits += b.toString(2).padStart(8, "0")
  return bits.match(/.{1,5}/g).map((c) => B32[parseInt(c.padEnd(5, "0"), 2)]).join("")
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

// ── HTTP helpers ───────────────────────────────────────────────────────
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
const staffOut = (m) => ({ id: m.id, name: m.name, email: m.email, role: m.role })
const hash = (s) => createHmac("sha256", "mock").update(s).digest("hex")

// ── Routes ─────────────────────────────────────────────────────────────
async function route(req, res, url) {
  const p = url.pathname
  const m = req.method
  const body = m === "GET" || m === "DELETE" ? {} : await readBody(req)

  if (p === "/health") return send(res, 200, { ok: true })

  // Test hooks
  if (p === "/hooks/login-code" && m === "GET") {
    const code = emailState.get(String(url.searchParams.get("email")).toLowerCase())?.lastCode
    return code ? send(res, 200, { code }) : fail(res, 404, "not_found")
  }
  if (p === "/hooks/staff" && m === "POST") {
    const role = url.searchParams.get("role") ?? "operator"
    const member = { id: id("st_"), name: `Test ${role}`, email: `e2e-${role}-${randomBytes(3).toString("hex")}@ekocash.test`, role, password: randomBytes(12).toString("base64url"), totp: null, pendingTotp: null, backup: [], active: true, lastStep: null, codeFails: 0, codeLockedUntil: 0, pwFails: 0, pwLockedUntil: 0 }
    staff.set(member.id, member)
    return send(res, 200, { email: member.email, password: member.password })
  }

  if (!p.startsWith("/api/v1/")) return fail(res, 404, "not_found")
  if (KEY && req.headers["x-frontend-key"] !== KEY) return fail(res, 403, "forbidden_client")
  const api = p.slice("/api/v1".length)
  let match

  // Customer codes
  if (api === "/auth/customer/login-codes" && m === "POST") {
    const email = String(body.email ?? "").trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(res, 422, "invalid_email")
    const st = emailState.get(email) ?? { lastSentAt: 0, attempts: 0, lockedUntil: 0 }
    if (Date.now() - st.lastSentAt < MIN) return fail(res, 429, "too_soon", { retryInSeconds: Math.ceil((st.lastSentAt + MIN - Date.now()) / 1000) })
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
      return ok(res, 200, { email: login.email, resendAt: iso(st.lastSentAt + MIN), serverNow: iso(Date.now()), lockedUntil: st.lockedUntil > Date.now() ? iso(st.lockedUntil) : null })
    }
    if (match[2] === "/resend" && m === "POST") {
      if (Date.now() - st.lastSentAt < MIN) return fail(res, 429, "too_soon", { retryInSeconds: Math.ceil((st.lastSentAt + MIN - Date.now()) / 1000) })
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
      if (!customers.has(login.email)) customers.set(login.email, { profile: null })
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
      const phone = body.phone ? String(body.phone).replace(/[\s()-]/g, "").replace(/^0/, "+234") : null
      if (phone && !/^\+234[789]\d{9}$/.test(phone)) fields.phone = "invalid"
      if (Object.keys(fields).length) return fail(res, 422, "validation_failed", { fields })
      const now = iso(Date.now())
      c.profile = { confirmedAdultAt: now, acceptedTermsAt: now, phone, marketingOptIn: false, deletionRequestedAt: null }
      return ok(res, 201, { profile: profileOut(c.profile) })
    }
    if (api === "/me" && m === "PATCH") {
      if ("phone" in body) c.profile.phone = body.phone ? String(body.phone).replace(/[\s()-]/g, "").replace(/^0/, "+234") : null
      if ("marketingOptIn" in body) c.profile.marketingOptIn = Boolean(body.marketingOptIn)
      return ok(res, 200, { email: s.email, profile: profileOut(c.profile) })
    }
    if (api === "/me/deletion-request" && m === "POST") {
      c.profile.deletionRequestedAt ??= iso(Date.now())
      return ok(res, 200, { deletionRequestedAt: c.profile.deletionRequestedAt })
    }
    if (api === "/me/export" && m === "GET") {
      return ok(res, 200, { exportedAt: iso(Date.now()), email: s.email, createdAt: iso(Date.now()), profile: profileOut(c.profile), acceptedTermsVersion: "2026-12", savedUsernames: [], orders: [] })
    }
  }

  // Staff sign-in
  if (api === "/auth/staff/sign-ins" && m === "POST") {
    const member = [...staff.values()].find((s) => s.email === String(body.email ?? "").toLowerCase())
    if (member?.pwLockedUntil > Date.now()) return fail(res, 423, "locked", { retryInMinutes: Math.ceil((member.pwLockedUntil - Date.now()) / MIN) })
    if (!member || !member.active || member.password !== body.password) {
      if (member) {
        member.pwFails += 1
        if (member.pwFails >= 5) Object.assign(member, { pwFails: 0, pwLockedUntil: Date.now() + 15 * MIN })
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
      return ok(res, 200, { otpauthUri: `otpauth://totp/Ekocash%20Admin:${encodeURIComponent(member.email)}?secret=${member.pendingTotp}&issuer=Ekocash%20Admin&algorithm=SHA1&digits=6&period=30`, secret: member.pendingTotp.match(/.{1,4}/g).join(" "), email: member.email })
    }
    if (match[2] === "setup" && m === "POST") {
      if (member.totp || !member.pendingTotp) return fail(res, 410, "expired")
      const step = matchTotp(member.pendingTotp, String(body.code ?? ""), null)
      if (step === null) return codeFail()
      const codes = Array.from({ length: 10 }, () => `${randomBytes(3).toString("hex").slice(0, 5)}-${randomBytes(3).toString("hex").slice(0, 5)}`)
      Object.assign(member, { totp: member.pendingTotp, pendingTotp: null, lastStep: step, backup: codes.map((c) => c.replace("-", "")), codeFails: 0 })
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
        const c = String(body.code ?? "").toLowerCase().replace(/[^a-z0-9]/g, "")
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

  // Staff management (enough for the console to load)
  if (api === "/staff" && m === "GET") {
    const s = staffFrom(req)
    if (!s) return fail(res, 401, "unauthorized")
    if (s.member.role !== "admin") return fail(res, 403, "forbidden")
    const list = [...staff.values()].map((x) => ({ ...staffOut(x), active: x.active, twoFactorSetUp: Boolean(x.totp), lastLoginAt: null, createdAt: iso(Date.now()) }))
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
