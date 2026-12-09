"use server"

import { refresh } from "next/cache"

import { requireBuyer } from "@/lib/auth/customer"
import { addUsername, MAX_SAVED_USERNAMES, removeUsername, setDefaultUsername } from "@/lib/auth/profiles"
import { normaliseUsername, USERNAME_LABEL_MAX as LABEL_MAX, usernameError } from "@/lib/username"

const RETURN_TO = "/account/usernames"

export type AddUsernameField = "username" | "usernameRepeat" | "label"

export type AddUsernameState = {
  errors: Partial<Record<AddUsernameField, string>>
  formError?: string
  /** Bumped on each save, so the form knows to clear itself. */
  savedCount: number
}

export async function addSavedUsername(prev: AddUsernameState, formData: FormData): Promise<AddUsernameState> {
  const { email, profile } = await requireBuyer(RETURN_TO)
  const username = normaliseUsername(formData.get("username"))
  const repeat = normaliseUsername(formData.get("usernameRepeat"))
  const label = String(formData.get("label") ?? "").trim()
  const errors: AddUsernameState["errors"] = {}

  const badUsername = usernameError(username)
  if (badUsername) errors.username = badUsername
  else if (repeat !== username) errors.usernameRepeat = "The two usernames don't match. Check both boxes, including capital letters."
  else if (profile.usernames.some((u) => u.username === username)) errors.username = "You've already saved this username."
  if (label.length > LABEL_MAX) errors.label = `Keep the label to ${LABEL_MAX} characters or fewer.`
  if (Object.keys(errors).length) return { errors, savedCount: prev.savedCount }

  if (profile.usernames.length >= MAX_SAVED_USERNAMES) {
    return { errors: {}, formError: `You can save up to ${MAX_SAVED_USERNAMES} usernames. Delete one to add another.`, savedCount: prev.savedCount }
  }

  addUsername(email, username, label || null)
  refresh()
  return { errors: {}, savedCount: prev.savedCount + 1 }
}

export async function makeDefaultUsername(id: string) {
  const { email } = await requireBuyer(RETURN_TO)
  setDefaultUsername(email, id)
  refresh()
}

export async function deleteSavedUsername(id: string) {
  const { email } = await requireBuyer(RETURN_TO)
  removeUsername(email, id)
  refresh()
}
