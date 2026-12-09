import "server-only"

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto"

/**
 * Authenticator app codes (TOTP, RFC 6238): SHA-1, 6 digits, 30-second steps.
 * Works with Google Authenticator, Microsoft Authenticator, 1Password, etc.
 */

const STEP_SECONDS = 30
const DIGITS = 6
/** Accept the code before and after the current one, for clock drift. */
const DRIFT_STEPS = 1
const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"

function base32Encode(bytes: Buffer): string {
  let bits = 0
  let value = 0
  let out = ""
  for (const byte of bytes) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      out += BASE32[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += BASE32[(value << (5 - bits)) & 31]
  return out
}

function base32Decode(text: string): Buffer {
  let bits = 0
  let value = 0
  const out: number[] = []
  for (const char of text.replace(/[\s=]/g, "").toUpperCase()) {
    const index = BASE32.indexOf(char)
    if (index < 0) throw new Error("Invalid base32 secret")
    value = (value << 5) | index
    bits += 5
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255)
      bits -= 8
    }
  }
  return Buffer.from(out)
}

/** A new 160-bit secret, base32 encoded as authenticator apps expect. */
export function newTotpSecret(): string {
  return base32Encode(randomBytes(20))
}

function codeAt(secret: string, step: number): string {
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(step))
  const hmac = createHmac("sha1", base32Decode(secret)).update(counter).digest()
  const offset = hmac[hmac.length - 1] & 15
  const binary = hmac.readUInt32BE(offset) & 0x7fffffff
  return String(binary % 10 ** DIGITS).padStart(DIGITS, "0")
}

/**
 * The time step the code belongs to, or null if it doesn't match. Steps at
 * or before `lastUsedStep` are refused, so a code can't be used twice.
 */
export function matchTotp(secret: string, code: string, now: number, lastUsedStep: number | null): number | null {
  if (!/^\d{6}$/.test(code)) return null
  const current = Math.floor(now / 1000 / STEP_SECONDS)
  for (let step = current - DRIFT_STEPS; step <= current + DRIFT_STEPS; step++) {
    if (lastUsedStep !== null && step <= lastUsedStep) continue
    const expected = Buffer.from(codeAt(secret, step))
    if (timingSafeEqual(expected, Buffer.from(code))) return step
  }
  return null
}

/** The link an authenticator app reads from the QR code. */
export function totpUri({ issuer, account, secret }: { issuer: string; account: string; secret: string }): string {
  // encodeURIComponent, not URLSearchParams: some apps show a "+" for spaces.
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(account)}`
  const params = Object.entries({ secret, issuer, algorithm: "SHA1", digits: DIGITS, period: STEP_SECONDS })
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join("&")
  return `otpauth://totp/${label}?${params}`
}

/** The secret in groups of four, for typing into an app by hand. */
export function formatSecret(secret: string): string {
  return secret.match(/.{1,4}/g)?.join(" ") ?? secret
}
