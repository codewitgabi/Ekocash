import { requireBuyer } from "@/lib/auth/customer"
import { formatLocalPhone } from "@/lib/phone"

import { AccountHeading } from "../../_components/AccountHeading"
import { ContactForm } from "./ContactForm"
import { DataPrivacy } from "./DataPrivacy"
import { LogOutEverywhere } from "./LogOutEverywhere"
import { ProfileSection } from "./ProfileSection"
import { ThemePreference } from "./ThemePreference"

/** Contact details, appearance, data & privacy, and sessions. */
export async function ProfilePanel() {
  const { email, profile } = await requireBuyer("/account/profile")

  return (
    <div className="max-w-2xl">
      <AccountHeading title="Profile" />
      <div className="flex flex-col gap-6">
        <ProfileSection title="Contact details">
          <ContactForm email={email} phone={formatLocalPhone(profile.phone)} country={profile.country} marketing={profile.marketingOptIn} />
        </ProfileSection>
        <ProfileSection title="Appearance" description="Saved on this device.">
          <ThemePreference />
        </ProfileSection>
        <ProfileSection title="Data & privacy">
          <DataPrivacy deletionRequestedAt={profile.deletionRequestedAt} />
        </ProfileSection>
        <ProfileSection title="Sessions" description="Signed in on a phone or computer you no longer use? Sign out everywhere at once.">
          <LogOutEverywhere />
        </ProfileSection>
      </div>
    </div>
  )
}
