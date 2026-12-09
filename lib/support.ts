import "server-only"

import { randomInt } from "node:crypto"

import type { SupportTopic } from "@/lib/support-topics"

/**
 * Support tickets. Kept in server memory until the backend's support
 * endpoint exists (it will store the ticket and email the team and the
 * customer), so they reset when the server restarts.
 */

export type SupportTicket = {
  id: string
  email: string
  orderRef: string | null
  topic: SupportTopic
  message: string
  createdAt: number
}

const store: Map<string, SupportTicket> = ((globalThis as { __ekTickets?: Map<string, SupportTicket> }).__ekTickets ??= new Map())

export function createTicket(input: Omit<SupportTicket, "id" | "createdAt">): SupportTicket {
  let id: string
  do id = `T-${randomInt(100000, 1000000)}`
  while (store.has(id))
  const ticket = { ...input, id, createdAt: Date.now() }
  store.set(id, ticket)
  return ticket
}
