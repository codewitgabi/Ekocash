import "server-only"

import { randomUUID } from "node:crypto"

import { PROOF_IMAGE_MAX_BYTES } from "@/lib/admin/queue-types"

/**
 * Delivery screenshots. Kept in server memory until the backend's file
 * storage is ready, so they're lost when the server restarts.
 */

export type ProofImage = { id: string; orderRef: string; type: string; bytes: Buffer; at: number }

const store = ((globalThis as { __ekProofs?: Map<string, ProofImage> }).__ekProofs ??= new Map<string, ProofImage>())

/** The real image type from the file's first bytes; the browser's label isn't trusted. */
function sniffType(bytes: Buffer): string | null {
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png"
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg"
  if (bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp"
  return null
}

export type SaveProofResult = { ok: true; id: string } | { ok: false; reason: "too_large" | "not_image" }

export async function saveProofImage(file: File, orderRef: string): Promise<SaveProofResult> {
  if (file.size > PROOF_IMAGE_MAX_BYTES) return { ok: false, reason: "too_large" }
  const bytes = Buffer.from(await file.arrayBuffer())
  const type = sniffType(bytes)
  if (!type) return { ok: false, reason: "not_image" }
  const id = randomUUID()
  store.set(id, { id, orderRef, type, bytes, at: Date.now() })
  return { id: id, ok: true }
}

export function findProofImage(id: string): ProofImage | null {
  return store.get(id) ?? null
}
