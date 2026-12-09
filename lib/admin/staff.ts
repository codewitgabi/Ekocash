import "server-only"

import { randomUUID } from "node:crypto"

import { hashPassword } from "@/lib/admin/password"
import type { StaffRole } from "@/lib/admin/roles"

/**
 * Staff accounts. Kept in server memory until the backend's staff API is
 * ready, so they reset when the server restarts (and two-step verification
 * has to be set up again). In local development one admin is created from
 * STAFF_SEED_EMAIL and STAFF_SEED_PASSWORD; production staff come from the
 * backend.
 */

export type Staff = {
  id: string
  name: string
  email: string
  role: StaffRole
  passwordHash: string
  /** Confirmed authenticator secret. null until setup is finished. */
  totpSecret: string | null
  /** Secret shown during setup, until a code from it is entered. */
  pendingTotpSecret: string | null
  /** Last time step a code was accepted for, so codes can't be reused. */
  lastTotpStep: number | null
  backupCodeHashes: string[]
  /** Ties a just-finished setup to the sign-in that did it (see finishSetup). */
  setupNonce: string | null
  active: boolean
  lastLoginAt: number | null
  /** Bumped to sign the staff member out everywhere. */
  sessionVersion: number
  failedPasswords: number
  passwordLockedUntil: number | null
  failedCodes: number
  codeLockedUntil: number | null
  createdAt: number
}

const store = ((globalThis as { __ekStaff?: Map<string, Staff> }).__ekStaff ??= new Map<string, Staff>())
let seeding: Promise<void> | null = null

function seed(): Promise<void> {
  return (seeding ??= (async () => {
    const email = process.env.STAFF_SEED_EMAIL?.trim().toLowerCase()
    const password = process.env.STAFF_SEED_PASSWORD
    if (process.env.NODE_ENV === "production" || !email || !password) return
    if ([...store.values()].some((s) => s.email === email)) return
    const id = randomUUID()
    store.set(id, {
      id,
      name: process.env.STAFF_SEED_NAME?.trim() || "Admin",
      email,
      role: "admin",
      passwordHash: await hashPassword(password),
      totpSecret: null,
      pendingTotpSecret: null,
      lastTotpStep: null,
      backupCodeHashes: [],
      setupNonce: null,
      active: true,
      lastLoginAt: null,
      sessionVersion: 0,
      failedPasswords: 0,
      passwordLockedUntil: null,
      failedCodes: 0,
      codeLockedUntil: null,
      createdAt: Date.now(),
    })
  })())
}

/** A new account with a password; two-step verification is set up at first sign-in. */
export async function createStaff(input: { name: string; email: string; role: StaffRole; password: string }): Promise<Staff> {
  await seed()
  const id = randomUUID()
  const staff: Staff = {
    id,
    name: input.name,
    email: input.email,
    role: input.role,
    passwordHash: await hashPassword(input.password),
    totpSecret: null,
    pendingTotpSecret: null,
    lastTotpStep: null,
    backupCodeHashes: [],
    setupNonce: null,
    active: true,
    lastLoginAt: null,
    sessionVersion: 0,
    failedPasswords: 0,
    passwordLockedUntil: null,
    failedCodes: 0,
    codeLockedUntil: null,
    createdAt: Date.now(),
  }
  store.set(id, staff)
  return staff
}

export async function findStaffByEmail(email: string): Promise<Staff | null> {
  await seed()
  return [...store.values()].find((s) => s.email === email) ?? null
}

/** Everyone, by name. */
export async function allStaff(): Promise<Staff[]> {
  await seed()
  return [...store.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export async function findStaff(id: string): Promise<Staff | null> {
  await seed()
  return store.get(id) ?? null
}

export function updateStaff(id: string, change: Partial<Staff>): Staff | null {
  const staff = store.get(id)
  if (!staff) return null
  const next = { ...staff, ...change }
  store.set(id, next)
  return next
}
