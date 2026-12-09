import type { SiteSettings } from "@/lib/settings"

export type FaqItem = { id: string; q: string; a: string }

/** Shared FAQ answers. Pages pick the ones they need by id. */
export function faqItems({ brandName, gameName, hoursLabel }: SiteSettings): FaqItem[] {
  return [
    {
      id: "official",
      q: "Is this official?",
      a: `No. ${brandName} is an independent service. We're not affiliated with, endorsed by or operated by ${gameName} or Vatar Inc.`,
    },
    {
      id: "delivery-time",
      q: "How long does delivery take?",
      a: `We deliver during ${hoursLabel}. Your order page shows every step as it happens, and we email you when it's delivered.`,
    },
    {
      id: "payment-methods",
      q: "Which payment methods can I use?",
      a: "Card, USSD, or a bank transfer to a one-time account number. Flutterwave processes and verifies every payment, so we never see your card details.",
    },
    {
      id: "password",
      q: "Do you ever need my game password?",
      a: "Never. We only need your in-game username. Anyone asking for your password is not us.",
    },
    {
      id: "wrong-username",
      q: "What if I enter the wrong username?",
      a: "In-game transfers can't be undone, so the Game Naira would go to whoever owns that username. That's why we ask you to type it twice and confirm it before you pay. If you spot a mistake before we deliver, contact support with your order ref straight away.",
    },
  ]
}

export function pickFaq(settings: SiteSettings, ids: string[]): FaqItem[] {
  const all = faqItems(settings)
  return ids.flatMap((id) => all.filter((item) => item.id === id))
}
