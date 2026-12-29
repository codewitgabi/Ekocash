import { capText, type CapName } from "@/lib/order-caps"
import type { SiteSettings } from "@/lib/settings"

export const FAQ_GROUPS = ["Ordering", "Payments", "Delivery", "Refunds", "Account & safety"] as const
export type FaqGroup = (typeof FAQ_GROUPS)[number]

export type FaqItem = { id: string; group: FaqGroup; q: string; a: string }

/** Every FAQ answer. Pages pick the ones they need by id; /faq shows them all. */
export function faqItems(settings: SiteSettings): FaqItem[] {
  const { brandName, gameName, deliveryTimeText } = settings
  return [
    {
      id: "official",
      group: "Ordering",
      q: "Is this official?",
      a: `No. ${brandName} is an independent service. We're not affiliated with, endorsed by or operated by ${gameName} or Vatar Inc.`,
    },
    {
      id: "how-to-order",
      group: "Ordering",
      q: "How do I place an order?",
      a: "Pick a package, sign in with your email, type your in-game username twice, check it, then pay. Your order page shows every step until the Game Naira lands.",
    },
    {
      id: "wrong-username",
      group: "Ordering",
      q: "What if I enter the wrong username?",
      a: "In-game transfers can't be undone, so the Game Naira would go to whoever owns that username. Delivery starts automatically as soon as your payment is confirmed, so check the username before you pay: that's why we ask you to type it twice and confirm it. If the username doesn't exist in the game, the delivery can't go through and you're refunded automatically.",
    },
    {
      id: "limits",
      group: "Ordering",
      q: "What are the limits?",
      a: limitsAnswer(settings),
    },
    {
      id: "payment-methods",
      group: "Payments",
      q: "Which payment methods can I use?",
      a: settings.ghsRate
        ? "In naira: card, USSD, or a bank transfer to a one-time account number. In cedis: mobile money or card. You pick the currency before you pay. Flutterwave processes and verifies every payment, so we never see your card or mobile money details."
        : "Card, USSD, or a bank transfer to a one-time account number. Flutterwave processes and verifies every payment, so we never see your card details.",
    },
    {
      id: "paid-pending",
      group: "Payments",
      q: "I paid but my order says pending. What now?",
      a: "Bank transfers can take a few minutes to confirm. Keep your order page open; it updates by itself. If it still says pending after 30 minutes, contact support with your order ref. Please don't send a screenshot: we confirm payments directly with Flutterwave.",
    },
    {
      id: "automatic",
      group: "Delivery",
      q: "Is delivery automatic?",
      a: "Yes. As soon as your payment is confirmed, the Game Naira is sent straight to your game account, any time of day. You don't need to do anything else.",
    },
    {
      id: "delivery-time",
      group: "Delivery",
      q: "How long does delivery take?",
      a: `Delivered automatically, ${deliveryTimeText}. Your order page shows every step as it happens, and we email you when it's delivered.`,
    },
    {
      id: "delivery-fails",
      group: "Delivery",
      q: "What if delivery fails?",
      a: "If a delivery can't go through, for example because the username isn't found in the game, we refund you in full automatically, to the card or bank account you paid from. Your order page shows what happened, and we email you.",
    },
    {
      id: "refund",
      group: "Refunds",
      q: "Can I get a refund?",
      a: "If you paid and the delivery couldn't go through, yes, in full, and it happens automatically. Once Game Naira is delivered it can't be taken back, so delivered orders aren't refunded. Our refund policy has the details.",
    },
    {
      id: "why-email",
      group: "Account & safety",
      q: "Why do you need my email?",
      a: "You sign in with a code we email you, so there's no password to remember. We also send your receipt and delivery updates there.",
    },
    {
      id: "password",
      group: "Account & safety",
      q: "Do you ever need my game password?",
      a: "Never. We only need your in-game username. Anyone asking for your password is not us.",
    },
  ]
}

function limitsAnswer(settings: SiteSettings): string {
  const cap = (name: CapName, what: string) => {
    const text = capText(settings, name)
    return text && `${text.amount} ${what}${text.scope}`
  }
  const caps = [cap("firstOrderMax", "on your first order"), cap("perOrderMax", "per order"), cap("dailyMax", "per day")].filter(Boolean)
  if (caps.length === 0) return "There are no spending limits right now. If we add any, they'll show on the packages page before you buy."
  return `To keep accounts safe, you can spend up to ${caps.join(", ")}. The packages page always shows the current limits.`
}

export function pickFaq(settings: SiteSettings, ids: string[]): FaqItem[] {
  const all = faqItems(settings)
  return ids.flatMap((id) => all.filter((item) => item.id === id))
}
