import "server-only"

import { randomUUID } from "node:crypto"

/**
 * Dispute evidence files. Kept in server memory until the backend's file
 * storage is ready, so they're lost when the server restarts.
 */

export const EVIDENCE_MAX_BYTES = 5 * 1024 * 1024
export const EVIDENCE_MAX_FILES = 10

export type EvidenceFile = { id: string; orderRef: string; type: string; bytes: Buffer }

const store = ((globalThis as { __ekEvidence?: Map<string, EvidenceFile> }).__ekEvidence ??= new Map<string, EvidenceFile>())

/** The real type from the file's first bytes; the browser's label isn't trusted. */
function sniffType(bytes: Buffer): string | null {
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png"
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg"
  if (bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp"
  if (bytes.subarray(0, 5).toString("ascii") === "%PDF-") return "application/pdf"
  return null
}

export type SaveEvidenceResult = { ok: true; id: string; type: string } | { ok: false; reason: "too_large" | "wrong_type" | "empty" }

export async function saveEvidence(file: File, orderRef: string): Promise<SaveEvidenceResult> {
  if (file.size === 0) return { ok: false, reason: "empty" }
  if (file.size > EVIDENCE_MAX_BYTES) return { ok: false, reason: "too_large" }
  const bytes = Buffer.from(await file.arrayBuffer())
  const type = sniffType(bytes)
  if (!type) return { ok: false, reason: "wrong_type" }
  const id = randomUUID()
  store.set(id, { id, orderRef, type, bytes })
  return { ok: true, id, type }
}

export function findEvidence(id: string): EvidenceFile | null {
  return store.get(id) ?? null
}
