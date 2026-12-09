import { randomBytes } from "node:crypto"
import { NextResponse, type NextRequest } from "next/server"

import type { StaffRole } from "@/lib/admin/roles"
import { createStaff } from "@/lib/admin/staff"

/**
 * Local development only (404 in production): a fresh staff account for the
 * end-to-end tests. It signs in like anyone else, setting up two-step
 * verification on the first sign-in.
 *
 *   POST /api/dev/staff?role=operator   → { email, password }
 */
export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV === "production") return new NextResponse(null, { status: 404 })
  const role = (request.nextUrl.searchParams.get("role") ?? "operator") as StaffRole
  if (!["admin", "operator", "reporting"].includes(role)) return NextResponse.json({ error: "Unknown role." }, { status: 400 })

  const id = randomBytes(4).toString("hex")
  const email = `e2e-${role}-${id}@ekocash.test`
  const password = randomBytes(18).toString("base64url")
  await createStaff({ name: `Test ${role} ${id}`, email, role, password })
  return NextResponse.json({ email, password })
}
