import "server-only"

import { redirect } from "next/navigation"

import { getSiteSettings } from "@/lib/settings"

/** Sends people to /closed while an admin has paused new orders. */
export async function requireOrderingOpen() {
  const { closure } = await getSiteSettings()
  if (closure?.ordering === "block") redirect("/closed")
}
