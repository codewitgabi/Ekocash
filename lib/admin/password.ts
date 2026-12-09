import "server-only"

import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto"

/**
 * Staff password hashing (scrypt). Stand-in until the backend owns staff
 * accounts: it will hash and check passwords itself.
 */

const KEY_LENGTH = 64
const OPTIONS: ScryptOptions = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, KEY_LENGTH, OPTIONS, (error, key) => (error ? reject(error) : resolve(key)))
  )
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const key = await derive(password, salt)
  return `scrypt$${salt.toString("base64url")}$${key.toString("base64url")}`
}

export async function passwordMatches(password: string, stored: string): Promise<boolean> {
  const [scheme, salt, key] = stored.split("$")
  if (scheme !== "scrypt" || !salt || !key) return false
  const expected = Buffer.from(key, "base64url")
  const given = await derive(password, Buffer.from(salt, "base64url"))
  return given.length === expected.length && timingSafeEqual(given, expected)
}

/** A real hash of a random password, checked when the email is unknown so both cases take as long. */
let decoy: Promise<string> | null = null
export function decoyHash(): Promise<string> {
  return (decoy ??= hashPassword(randomBytes(24).toString("base64url")))
}
