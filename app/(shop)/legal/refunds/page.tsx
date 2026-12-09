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
      title: "Paid but not delivered: full refund",
      body: (
        <p>
          If you paid and we haven&apos;t delivered your Game Naira, you get your money back in full. This includes orders
          we cancel, deliveries that fail and payments that arrive after an order expired.
        </p>
      ),
    },
    {
      id: "delivered",
      title: "Delivered orders: no refund",
      body: (
        <p>
          Once Game Naira is in a game account, it can&apos;t be taken back, so we can&apos;t refund delivered orders. Your
          order page and delivery email show when an order was delivered.
        </p>
      ),
    },
    {
      id: "wrong-username",
      title: "Wrong username",
      body: (
        <>
          <p>
            <strong>Before delivery:</strong> contact support with your order ref straight away. We can correct the
            username or refund you.
          </p>
          <p>
            <strong>After delivery:</strong> the Game Naira has gone to the username you confirmed, so we can&apos;t refund
            it. This is why we ask you to type your username twice and confirm it before paying.
          </p>
        </>
      ),
    },
    {
      id: "amounts",
      title: "Paid the wrong amount",
      body: (
        <p>
          If a bank transfer is less or more than the order total, our team reviews the order and contacts you. We either
          refund the payment or the difference, or ask you to pay the rest before delivering.
        </p>
      ),
    },
    {
      id: "timing",
      title: "How long refunds take",
      body: (
        <p>
          Refunds go back to the card or bank account you paid from. We start a refund within 1 working day of approving it,
          and we email you when we do. Your bank may then take up to 10 working days to show it.
        </p>
      ),
    },
    {
      id: "how-to-ask",
      title: "How to ask for a refund",
      body: (
        <p>
          Use our <Link href="/support">support page</Link>, choose &ldquo;Refund&rdquo; and include your order ref, or email{" "}
          <a href={`mailto:${supportEmail}`}>{supportEmail}</a>. Please ask within 30 days of paying. You don&apos;t need to
          ask if a delivery fails: we contact you first.
        </p>
      ),
    },
    {
      id: "chargebacks",
      title: "Chargebacks",
      body: (
        <p>
          Please contact us before disputing a payment with your bank; it&apos;s usually faster. Disputing a payment for an
          order we delivered breaks our <Link href="/legal/terms">terms</Link> and may lead to your account being closed.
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
