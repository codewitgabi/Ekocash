"use server"

import { refresh } from "next/cache"

import { requireBuyer } from "@/lib/auth/customer"
import { addUsername, MAX_SAVED_USERNAMES, removeUsername, setDefaultUsername, type UsernameChange } from "@/lib/auth/profiles"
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
      case "unavailable":
        return { errors: {}, formError: "We couldn't save it just now. Try again in a minute.", savedCount: prev.savedCount }
      case "invalid": {
        const errors: AddUsernameState["errors"] = {
          ...(result.fields.username
            ? { username: usernameError(username) ?? "Use letters, numbers, dots, dashes and underscores only." }
            : {}),
          ...(result.fields.label ? { label: `Keep the label to ${LABEL_MAX} characters or fewer.` } : {}),
        }
        return Object.keys(errors).length
          ? { errors, savedCount: prev.savedCount }
          : { errors: {}, formError: "That username couldn't be saved. Check it and try again.", savedCount: prev.savedCount }
      }
    }
  }
  refresh()
  return { errors: {}, savedCount: prev.savedCount + 1 }
}

/** null when it worked, otherwise a message to show. */
function changeError(result: UsernameChange): string | null {
  if (result === "ok") return null
  return result === "not_found"
    ? "That username was already removed. The list has been updated."
    : "That didn't go through. Try again in a minute."
}

export async function makeDefaultUsername(id: string): Promise<string | null> {
  const { session } = await requireBuyer(RETURN_TO)
  const result = await setDefaultUsername(session, id)
  refresh()
  return changeError(result)
}

export async function deleteSavedUsername(id: string): Promise<string | null> {
  const { session } = await requireBuyer(RETURN_TO)
  const result = await removeUsername(session, id)
  refresh()
  return changeError(result)
}
