import "server-only"

import { randomInt, timingSafeEqual } from "node:crypto"

import { sign } from "@/lib/signed-cookie"

/**
 * One-time backup codes for staff who lose their authenticator. Shown once,
 * stored only as HMACs. Format: xxxxx-xxxxx (no 0/o, 1/l/i).
 */

export const BACKUP_CODE_COUNT = 10
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"

function part() {
  return Array.from({ length: 5 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")
}

/** Lowercase, no spaces; the dash is optional when typed. */
export function normaliseBackupCode(input: string): string {
  const compact = input.toLowerCase().replace(/[^a-z0-9]/g, "")
  return compact.length === 10 ? `${compact.slice(0, 5)}-${compact.slice(5)}` : compact
}

export function hashBackupCode(staffId: string, code: string): string {
  return sign(`backup-code:${staffId}:${normaliseBackupCode(code)}`)
}

export function newBackupCodes(staffId: string): { codes: string[]; hashes: string[] } {
  const codes = Array.from({ length: BACKUP_CODE_COUNT }, () => `${part()}-${part()}`)
  return { codes, hashes: codes.map((code) => hashBackupCode(staffId, code)) }
}

/** The index of the matching unused code, or -1. */
export function findBackupCode(staffId: string, input: string, hashes: string[]): number {
  const given = Buffer.from(hashBackupCode(staffId, input))
  return hashes.findIndex((hash) => {
    const stored = Buffer.from(hash)
    return stored.length === given.length && timingSafeEqual(stored, given)
  })
}
