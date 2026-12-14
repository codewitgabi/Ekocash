import Link from "next/link"
import type { Metadata } from "next"

import { getSiteSettings } from "@/lib/settings"

import { LegalDocument, type LegalSection } from "../_components/LegalDocument"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `Refund policy · ${brandName}` }
}

export default async function RefundsPage() {
  const { brandName, supportEmail } = await getSiteSettings()

  const sections: LegalSection[] = [
    {
      id: "not-delivered",
      title: "Paid but not delivered: automatic full refund",
      body: (
        <>
          <p>
            Delivery is automatic. If you paid and the delivery can&apos;t go through, for example because the username isn&apos;t found in
            the game, we refund you in full, automatically, to the card or bank account you paid from. You don&apos;t need to ask.
          </p>
          <p>Orders we cancel, and payments that arrive after an order expired and aren&apos;t delivered, are also refunded in full.</p>
        </>
      ),
    },
    {
      id: "delivered",
      title: "Delivered orders: no refund",
      body: (
        <p>
          Once Game Naira is in a game account, it can&apos;t be taken back, so we can&apos;t refund delivered orders. Your order page and
          delivery email show when an order was delivered.
        </p>
      ),
    },
    {
      id: "wrong-username",
      title: "Wrong username",
      body: (
        <>
          <p>Delivery starts automatically as soon as your payment is confirmed, so the username can&apos;t be changed after you pay.</p>
          <p>
            <strong>If the username doesn&apos;t exist in the game:</strong> the delivery can&apos;t go through, and you&apos;re refunded in
            full automatically.
          </p>
          <p>
            <strong>If it belongs to someone else:</strong> the Game Naira goes to the username you typed and confirmed, so we can&apos;t
            refund it. This is why we ask you to type your username twice and confirm it before paying.
          </p>
        </>
      ),
    },
    {
      id: "amounts",
      title: "Paid the wrong amount",
      body: (
        <p>
          If a bank transfer is less or more than the order total, our team reviews the order and contacts you. We either refund the payment
          or the difference, or ask you to pay the rest before delivering.
        </p>
      ),
    },
    {
      id: "timing",
      title: "How long refunds take",
      body: (
        <p>
          Refunds go back to the card or bank account you paid from. When a delivery can&apos;t go through, the refund starts automatically
          and we email you when it does. Any other refund starts within 1 working day of approving it. Your bank may then take up to 10
          working days to show it.
        </p>
      ),
    },
    {
      id: "how-to-ask",
      title: "How to ask for a refund",
      body: (
        <p>
          Use our <Link href="/support">support page</Link>, choose &ldquo;Refund&rdquo; and include your order ref, or email{" "}
          <a href={`mailto:${supportEmail}`}>{supportEmail}</a>. Please ask within 30 days of paying. You don&apos;t need to ask if a
          delivery can&apos;t go through: that refund is automatic.
        </p>
      ),
    },
    {
      id: "chargebacks",
      title: "Chargebacks",
      body: (
        <p>
          Please contact us before disputing a payment with your bank; it&apos;s usually faster. Disputing a payment for an order we
          delivered breaks our <Link href="/legal/terms">terms</Link> and may lead to your account being closed.
        </p>
      ),
    },
  ]

  return (
    <LegalDocument
      title="Refund policy"
      intro={<p>When {brandName} refunds an order, how long it takes and how to ask.</p>}
      sections={sections}
    />
  )
}
