import Link from "next/link"
import type { Metadata } from "next"

import { getSiteSettings } from "@/lib/settings"

import { LegalDocument, type LegalSection } from "../_components/LegalDocument"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `Privacy policy · ${brandName}` }
}

const PROCESSORS = [
  ["Flutterwave", "processes and verifies payments"],
  ["Resend", "sends our emails (login codes, receipts, updates)"],
  ["Sentry", "records errors so we can fix problems"],
  ["Railway", "hosts our servers and database"],
  ["Cloudflare", "runs the security check on our forms"],
]

export default async function PrivacyPage() {
  const { brandName, registeredName, cacNo, supportEmail } = await getSiteSettings()

  const sections: LegalSection[] = [
    {
      id: "controller",
      title: "Who is responsible for your data",
      body: (
        <p>
          {registeredName} (RC {cacNo}), which operates {brandName}, is the data controller for the personal data described here. This
          notice is given under the Nigeria Data Protection Act 2023 (NDPA).
        </p>
      ),
    },
    {
      id: "what-we-collect",
      title: "What we collect",
      body: (
        <ul>
          <li>
            <strong>Email address</strong>, to sign you in and send receipts and order updates.
          </li>
          <li>
            <strong>Phone number</strong>, if you give it, to reach you about an order.
          </li>
          <li>
            <strong>In-game usernames</strong> you order for or save.
          </li>
          <li>
            <strong>Order and payment records</strong>: packages, amounts, times and payment references. We never see or store your card
            details.
          </li>
          <li>
            <strong>IP address and device information</strong>, to prevent fraud and keep accounts safe.
          </li>
          <li>
            <strong>Messages</strong> you send to support.
          </li>
        </ul>
      ),
    },
    {
      id: "why",
      title: "Why we use it, and our lawful basis",
      body: (
        <ul>
          <li>
            <strong>To take and deliver your orders</strong>: needed to perform our contract with you.
          </li>
          <li>
            <strong>To keep financial records</strong>: needed to meet our legal obligations.
          </li>
          <li>
            <strong>To prevent fraud and misuse</strong>: our legitimate interest in keeping customers and the service safe.
          </li>
          <li>
            <strong>To send offers and news</strong>: only with your consent, which you can withdraw on your profile page at any time.
          </li>
        </ul>
      ),
    },
    {
      id: "sharing",
      title: "Who we share it with",
      body: (
        <>
          <p>We use these service providers, who process data for us under contract:</p>
          <ul>
            {PROCESSORS.map(([name, role]) => (
              <li key={name}>
                <strong>{name}</strong> {role}.
              </li>
            ))}
          </ul>
          <p>
            We may also share data with banks, regulators or law enforcement when the law requires it or to investigate fraud. We never sell
            your data.
          </p>
        </>
      ),
    },
    {
      id: "transfers",
      title: "Data sent outside Nigeria",
      body: (
        <p>
          Some of these providers store data outside Nigeria. When that happens we rely on the safeguards the NDPA allows, such as
          contractual protections, so your data stays protected to the same standard.
        </p>
      ),
    },
    {
      id: "retention",
      title: "How long we keep it",
      body: (
        <ul>
          <li>Account details: while your account is open, and deleted after you ask us to close it.</li>
          <li>Order and payment records: 6 years, as tax and accounting law requires.</li>
          <li>IP address and device information: 12 months.</li>
          <li>Support messages: 2 years after your last message.</li>
        </ul>
      ),
    },
    {
      id: "rights",
      title: "Your rights",
      body: (
        <>
          <p>Under the NDPA you can ask us to:</p>
          <ul>
            <li>give you a copy of your data;</li>
            <li>correct data that&apos;s wrong;</li>
            <li>delete your data, unless we must keep it by law;</li>
            <li>restrict or object to how we use it;</li>
            <li>send your data to you or another provider in a common format;</li>
            <li>stop using it for offers, by withdrawing consent.</li>
          </ul>
          <p>
            You can also complain to the Nigeria Data Protection Commission (NDPC). We&apos;d appreciate the chance to sort things out
            first.
          </p>
        </>
      ),
    },
    {
      id: "how-to",
      title: "How to use your rights",
      body: (
        <p>
          On your <Link href="/account/profile">profile page</Link> you can download your data, change your details and email choices, and
          ask us to delete your account. For anything else, email <a href={`mailto:${supportEmail}`}>{supportEmail}</a>. We reply within 30
          days.
        </p>
      ),
    },
    {
      id: "security",
      title: "Security and cookies",
      body: (
        <>
          <p>
            We protect your data with encryption in transit, access controls and regular reviews. We sign you in with emailed codes, so
            there&apos;s no password to steal.
          </p>
          <p>
            We only use essential cookies: one keeps you signed in and others keep an order in progress. Your theme choice is saved on your
            device. We don&apos;t use advertising cookies.
          </p>
        </>
      ),
    },
    {
      id: "changes",
      title: "Changes to this notice",
      body: <p>If we change how we use your data, we&apos;ll update this page and its date, and email you about important changes.</p>,
    },
  ]

  return (
    <LegalDocument
      title="Privacy policy"
      intro={<p>What personal data {brandName} collects, why, who sees it, and the rights you have over it.</p>}
      sections={sections}
    />
  )
}
