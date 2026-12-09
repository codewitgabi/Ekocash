import { requireBuyer } from "@/lib/auth/customer"
import { MAX_SAVED_USERNAMES, savedUsernames } from "@/lib/auth/profiles"

import { AccountHeading } from "../../_components/AccountHeading"
import { AddUsernameForm } from "./AddUsernameForm"
import { UsernameRow } from "./UsernameRow"

/** Saved usernames (default first) and a form to add another. */
export async function UsernamesPanel() {
  const { profile } = await requireBuyer("/account/usernames")
  const usernames = savedUsernames(profile)

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem] lg:items-start">
      <div>
        <AccountHeading title="Saved usernames">
          Pick one with a tap when you buy. The default is filled in for you.
        </AccountHeading>
        {usernames.length === 0 ? (
          <p className="rounded-3xl border border-dashed px-6 py-10 text-center text-muted-foreground">
            No saved usernames yet. Add the game accounts you buy for most.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {usernames.map((u) => (
              <UsernameRow key={u.id} entry={u} isDefault={u.id === profile.defaultUsernameId} />
            ))}
          </ul>
        )}
      </div>
      <section aria-labelledby="add-username-title" className="rounded-3xl bg-muted px-6 py-6">
        <h2 id="add-username-title" className="mb-5 text-lg font-medium">
          Add a username
        </h2>
        {usernames.length >= MAX_SAVED_USERNAMES ? (
          <p className="text-sm text-muted-foreground">
            You&apos;ve saved {MAX_SAVED_USERNAMES}, the most allowed. Delete one to add another.
          </p>
        ) : (
          <AddUsernameForm />
        )}
      </section>
    </div>
  )
}
