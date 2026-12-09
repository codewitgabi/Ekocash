import type { Metadata } from "next"

import { getSiteSettings } from "@/lib/settings"

import { LegalDocument, type LegalSection } from "../_components/LegalDocument"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `Disclaimer · ${brandName}` }
}

export default async function DisclaimerPage() {
  const { brandName, registeredName, gameName } = await getSiteSettings()

  const sections: LegalSection[] = [
    {
      id: "independent",
      title: "Not affiliated with the game",
      body: (
        <p>
          {brandName} is an independent service run by {registeredName}. We are not affiliated with, endorsed by or
          operated by {gameName} or Vatar Inc. {gameName}, its logos and its in-game currency names are trademarks of their
          owners and are used only to describe what we deliver.
        </p>
      ),
    },
    {
      id: "no-cash-value",
      title: "Game Naira has no cash value",
      body: (
        <p>
          Game Naira is an in-game currency, not real naira or legal tender. It can only be used inside {gameName}. We
          don&apos;t buy it back or exchange it for money, and it isn&apos;t an investment.
        </p>
      ),
    },
    {
      id: "game-rules",
      title: "The game's rules apply",
      body: (
        <p>
          Your game account and everything in it are governed by the rules of {gameName}. Its makers can change the game,
          its currency or its rules, or suspend accounts, at any time. We have no control over this and aren&apos;t
          responsible for it.
        </p>
      ),
    },
    {
      id: "information",
      title: "Information on this site",
      body: (
        <p>
          We keep this site accurate and up to date, but delivery times and other estimates are a guide, not a promise.
        </p>
      ),
    },
  ]

  return (
    <LegalDocument
      title="Disclaimer"
      intro={<p>What {brandName} is, and isn&apos;t.</p>}
      sections={sections}
    />
  )
}
