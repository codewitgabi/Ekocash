import Link from "next/link"
import type { Metadata } from "next"

import { getSiteSettings } from "@/lib/settings"

import { LegalDocument, type LegalSection } from "../_components/LegalDocument"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `Terms of service · ${brandName}` }
}

export default async function TermsPage() {
  const { brandName, registeredName, cacNo, gameName, supportEmail } = await getSiteSettings()

  const sections: LegalSection[] = [
    {
      id: "who-we-are",
      title: "Who we are",
      body: (
        <p>
          {brandName} is operated by {registeredName}, a company registered in Nigeria (RC {cacNo}). In these terms, &ldquo;we&rdquo; and
          &ldquo;us&rdquo; mean {registeredName}, and &ldquo;you&rdquo; means the person using {brandName}.
        </p>
      ),
    },
    {
      id: "eligibility",
      title: "Who can use this service",
      body: (
        <p>
          You must be 18 or older to buy from us. By placing an order you confirm that you are, and that you&apos;re buying for a {gameName}{" "}
          account you own or have permission to top up.
        </p>
      ),
    },
    {
      id: "independence",
      title: "We are independent",
      body: (
        <p>
          {brandName} is an independent service. We are not affiliated with, endorsed by or operated by {gameName} or Vatar Inc. {gameName}{" "}
          and its names and marks belong to their owners. See our <Link href="/legal/disclaimer">disclaimer</Link>.
        </p>
      ),
    },
    {
      id: "orders",
      title: "Orders and payment",
      body: (
        <>
          <p>
            Each package shows its price in naira and the amount of Game Naira you get. Prices are set by us and can change, but the price
            shown when you place an order is the price you pay for that order.
          </p>
          <p>
            You have 30 minutes to pay after placing an order. Payments are processed by Flutterwave by card, USSD or bank transfer. An
            order counts as paid only when Flutterwave confirms the payment to us; screenshots and receipts are not proof of payment. If you
            pay less or more than the order total, or pay after the order expires, we review the order before delivering or refunding.
          </p>
          <p>We may refuse or cancel an order, for example if we suspect fraud. If you&apos;ve paid, we refund you in full.</p>
        </>
      ),
    },
    {
      id: "delivery",
      title: "Delivery",
      body: (
        <p>
          Delivery is automatic. Once your payment is confirmed, the Game Naira is sent straight to the in-game username on your order, at
          any time of day. We aim to deliver quickly, but times are estimates, not guarantees, and delivery can sometimes pause for a short
          while; orders paid during a pause are delivered once it resumes, or refunded. If a delivery can&apos;t go through, for example
          because the username isn&apos;t found in the game, we refund you in full automatically. Your order page shows each step, and we
          email you when it&apos;s delivered.
        </p>
      ),
    },
    {
      id: "username",
      title: "Your username is your responsibility",
      body: (
        <p>
          We deliver to the username exactly as you typed and confirmed it. Game Naira sent in the game can&apos;t be recalled. If you give
          us the wrong username, we aren&apos;t responsible for a delivery to that username and can&apos;t refund it. Delivery starts
          automatically as soon as your payment is confirmed, so check the username before you pay.
        </p>
      ),
    },
    {
      id: "refunds",
      title: "Refunds",
      body: (
        <p>
          Paid orders we can&apos;t deliver are refunded in full, automatically, to the payment method you used. Delivered orders are not
          refundable. Our <Link href="/legal/refunds">refund policy</Link> explains how refunds work.
        </p>
      ),
    },
    {
      id: "prohibited",
      title: "What you must not do",
      body: (
        <ul>
          <li>Use a card, bank account or identity that isn&apos;t yours, or that you aren&apos;t allowed to use.</li>
          <li>Use our service for fraud, money laundering or anything else illegal.</li>
          <li>Try to get Game Naira without paying, or reverse a payment for an order we delivered.</li>
          <li>Interfere with, overload or try to break into our service.</li>
          <li>Break the rules of {gameName} through your use of our service.</li>
        </ul>
      ),
    },
    {
      id: "suspension",
      title: "Suspending accounts",
      body: (
        <p>
          We may suspend or close your account, or refuse orders, if you break these terms or we reasonably suspect fraud or misuse. Where
          the law allows, we may share information with Flutterwave, banks or the authorities.
        </p>
      ),
    },
    {
      id: "liability",
      title: "Our liability",
      body: (
        <>
          <p>
            We are responsible for delivering what you paid for. If we don&apos;t, we refund the amount you paid for that order. To the
            extent the law allows, that refund is the limit of our liability for an order.
          </p>
          <p>
            We aren&apos;t responsible for what {gameName} or Vatar Inc. do, including changes to the game, its currency or your game
            account. Nothing in these terms limits rights you have under Nigerian consumer protection law.
          </p>
        </>
      ),
    },
    {
      id: "changes",
      title: "Changes to these terms",
      body: (
        <p>
          We may update these terms. The date at the top shows when they last changed. Orders are covered by the terms in place when you
          placed them.
        </p>
      ),
    },
    {
      id: "law",
      title: "Governing law",
      body: <p>These terms are governed by the laws of the Federal Republic of Nigeria, and Nigerian courts have jurisdiction.</p>,
    },
    {
      id: "contact",
      title: "Contact",
      body: (
        <p>
          Questions about these terms? Use our <Link href="/support">support page</Link> or email{" "}
          <a href={`mailto:${supportEmail}`}>{supportEmail}</a>.
        </p>
      ),
    },
  ]

  return (
    <LegalDocument
      title="Terms of service"
      intro={<p>The agreement between you and {brandName} when you use our site and buy Game Naira from us.</p>}
      sections={sections}
    />
  )
}
