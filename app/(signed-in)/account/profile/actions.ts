"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { requireBuyer } from "@/lib/auth/customer";
import {
  requestDeletion,
  updateContact as saveContact,
} from "@/lib/auth/profiles";
import { endAllSessions } from "@/lib/auth/session";
import { clearDraft } from "@/lib/buy/draft";
import { normalisePhone, PHONE_ERROR } from "@/lib/phone";

const RETURN_TO = "/account/profile";

export type ContactState = { phoneError?: string; savedCount: number };

/** Phone number and the marketing email choice. */
export async function updateContact(
  prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const { session } = await requireBuyer(RETURN_TO);
  const phone = normalisePhone(formData.get("phone"));
  if (phone === undefined)
    return { phoneError: PHONE_ERROR, savedCount: prev.savedCount };

  if (
    (await saveContact(session, {
      phone,
      marketingOptIn: formData.get("marketing") === "on",
    })) === "invalid_phone"
  ) {
    return { phoneError: PHONE_ERROR, savedCount: prev.savedCount };
  }
  refresh();
  return { savedCount: prev.savedCount + 1 };
}

/** Records the request; an admin deletes the account and emails to confirm. */
export async function requestAccountDeletion() {
  const { session, profile } = await requireBuyer(RETURN_TO);
  if (!profile.deletionRequestedAt) await requestDeletion(session);
  refresh();
}

/** Signs this customer out everywhere, including here. */
export async function logOutEverywhere() {
  await requireBuyer(RETURN_TO);
  await Promise.all([endAllSessions(), clearDraft()]);
  redirect("/login");
}
