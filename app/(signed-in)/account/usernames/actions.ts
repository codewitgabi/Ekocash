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

const LIMIT_MESSAGE = `You can save up to ${MAX_SAVED_USERNAMES} usernames. Delete one to add another.`

export async function addSavedUsername(prev: AddUsernameState, formData: FormData): Promise<AddUsernameState> {
  const { profile, session } = await requireBuyer(RETURN_TO)
  const username = normaliseUsername(formData.get("username"))
  const repeat = normaliseUsername(formData.get("usernameRepeat"))
  const label = String(formData.get("label") ?? "").trim()
  const errors: AddUsernameState["errors"] = {}

  const badUsername = usernameError(username)
  if (badUsername) errors.username = badUsername
  else if (repeat !== username) errors.usernameRepeat = "The two usernames don't match. Check both boxes, including capital letters."
  if (label.length > LABEL_MAX) errors.label = `Keep the label to ${LABEL_MAX} characters or fewer.`
  if (Object.keys(errors).length) return { errors, savedCount: prev.savedCount }
  if (profile.usernames.length >= MAX_SAVED_USERNAMES) return { errors: {}, formError: LIMIT_MESSAGE, savedCount: prev.savedCount }

  const result = await addUsername(session, username, label || null)
  if (!result.ok) {
    switch (result.reason) {
      case "duplicate":
        return { errors: { username: "You've already saved this username." }, savedCount: prev.savedCount }
      case "limit_reached":
        return { errors: {}, formError: LIMIT_MESSAGE, savedCount: prev.savedCount }
      case "invalid":
        return {
          errors: {
            ...(result.fields.username ? { username: usernameError(username) ?? "Use letters, numbers, dots, dashes and underscores only." } : {}),
            ...(result.fields.label ? { label: `Keep the label to ${LABEL_MAX} characters or fewer.` } : {}),
          },
          savedCount: prev.savedCount,
        }
    }
  }
  refresh()
  return { errors: {}, savedCount: prev.savedCount + 1 }
}

export async function makeDefaultUsername(id: string) {
  const { session } = await requireBuyer(RETURN_TO)
  await setDefaultUsername(session, id)
  refresh()
}

export async function deleteSavedUsername(id: string) {
  const { session } = await requireBuyer(RETURN_TO)
  await removeUsername(session, id)
  refresh()
}
