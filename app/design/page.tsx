import { ArrowRightIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { ThemeToggle } from "@/components/layout/ThemeToggle"
import type { Metadata } from "next"

/** The internal component showcase: not for search results or sharing. */
export const metadata: Metadata = { title: "Design system", robots: { index: false, follow: false } }

import {
  LoadingDemo,
  ToastDemo,
  TooltipDemo,
} from "./_components/showcase-client"

const buttonRows = [
  {
    title: "Primary · lift + shine",
    body: "Hover: rise 2px, Crail edge, light sweep 700ms. Press: scale 0.97. One per screen.",
    demo: <Button size="lg">Pay ₦[AMOUNT]</Button>,
  },
  {
    title: "Hero CTA · pulse ring",
    body: "Terracotta ring every 2.2s. Once per page, landing only.",
    demo: (
      <Button size="lg" variant="hero">
        Buy game cash
      </Button>
    ),
  },
  {
    title: "Secondary · fill sweep",
    body: "A deeper tint fills from the left in 350ms.",
    demo: (
      <Button size="lg" variant="secondary">
        View packages
      </Button>
    ),
  },
  {
    title: "Brand (Bark) · arrow nudge",
    body: "The arrow slides 5px on hover. For navigation-style actions.",
    demo: (
      <Button size="lg" variant="brand">
        Track order
        <ArrowRightIcon data-icon="inline-end" />
      </Button>
    ),
  },
  {
    title: "Outline / ghost · tint",
    body: "A 14% Terracotta tint on hover. Same press scale.",
    demo: (
      <div className="flex gap-2">
        <Button size="lg" variant="outline">
          Outline
        </Button>
        <Button size="lg" variant="ghost">
          Ghost
        </Button>
      </div>
    ),
  },
  {
    title: "Destructive · brighten",
    body: "No playful motion: brighten and a red shadow only.",
    demo: (
      <Button size="lg" variant="destructive">
        Cancel order
      </Button>
    ),
  },
  {
    title: "Loading · spinner",
    body: "Keeps its width, disabled, aria-busy. 0.8s turn. Press it to try.",
    demo: <LoadingDemo />,
  },
  {
    title: "Link",
    body: "Inline links and text actions.",
    demo: (
      <Button variant="link" className="px-0">
        Forgot your PIN?
      </Button>
    ),
  },
]

const swatches = [
  { name: "background", bg: "--background", fg: "--foreground" },
  { name: "card", bg: "--card", fg: "--card-foreground" },
  { name: "primary", bg: "--primary", fg: "--primary-foreground" },
  { name: "primary-edge", bg: "--primary-edge", fg: "--primary-foreground" },
  { name: "secondary", bg: "--secondary", fg: "--secondary-foreground" },
  { name: "muted", bg: "--muted", fg: "--muted-foreground" },
  { name: "accent", bg: "--accent", fg: "--accent-foreground" },
  { name: "brand", bg: "--brand", fg: "--brand-foreground" },
  { name: "destructive", bg: "--destructive", fg: "--destructive-foreground" },
  { name: "border", bg: "--border", fg: "--foreground" },
  { name: "input", bg: "--input", fg: "--foreground" },
  { name: "ring", bg: "--ring", fg: "--primary-foreground" },
]

const charts = ["--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5"]

function SectionHeading({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string
  title: string
  children?: React.ReactNode
}) {
  return (
    <div className="mb-6 flex flex-col gap-1">
      <p className="font-mono text-xs tracking-[0.2em] text-muted-foreground uppercase">
        {eyebrow}
      </p>
      <h2 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
        {title}
      </h2>
      {children ? (
        <p className="max-w-2xl text-sm text-muted-foreground">{children}</p>
      ) : null}
    </div>
  )
}

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-5 py-10 sm:px-8 sm:py-14">
      {/* Header */}
      <header className="flex flex-col gap-6 border-b border-foreground pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <p className="font-mono text-xs tracking-[0.2em] text-muted-foreground uppercase">
            Ekocash · Design tokens v1 · shadcn/ui
          </p>
          <h1 className="font-heading text-4xl font-semibold tracking-tight sm:text-6xl">
            Terracotta &amp; Bark
          </h1>
          <p className="max-w-xl text-muted-foreground">
            Internal reference page. Every button, surface and token on this page reads from{" "}
            <code className="font-mono text-sm text-foreground">
              app/globals.css
            </code>
            . Switch modes to check both palettes.
          </p>
        </div>
        <ThemeToggle className="self-start border sm:self-auto" />
      </header>

      {/* Buttons + glass */}
      <section>
        <SectionHeading eyebrow="Motion · hover and press" title="Animated buttons & liquid glass" />
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="gap-0 py-0">
            <ul className="divide-y">
              {buttonRows.map((row) => (
                <li
                  key={row.title}
                  className="grid gap-3 px-6 py-5 sm:grid-cols-[minmax(0,13rem)_1fr] sm:items-center sm:gap-6"
                >
                  <div>{row.demo}</div>
                  <div>
                    <p className="font-medium">{row.title}</p>
                    <p className="text-sm text-muted-foreground">{row.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          {/* Liquid glass scene */}
          <div className="relative isolate flex min-h-[34rem] flex-col overflow-hidden rounded-2xl border bg-secondary">
            <div aria-hidden="true" className="absolute inset-0 -z-10">
              <div className="absolute -top-24 -left-24 size-96 rounded-full bg-primary" />
              <div className="absolute top-28 -right-6 size-44 rounded-full bg-primary-edge" />
              <div className="absolute -right-16 -bottom-28 size-80 rounded-full bg-brand" />
              <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-between px-2">
                {Array.from({ length: 12 }).map((_, i) => (
                  <span key={i} className="h-12 w-6 bg-foreground/80" />
                ))}
              </div>
            </div>

            <div className="flex flex-1 flex-col items-center gap-8 p-6 sm:p-8">
              <Tabs defaultValue="packages">
                <TabsList className="glass h-auto! gap-1 rounded-full p-1">
                  {["Packages", "Orders", "Support"].map((tab) => (
                    <TabsTrigger
                      key={tab}
                      value={tab.toLowerCase()}
                      className="h-9 rounded-full px-4 text-foreground/75 data-active:bg-card/85 data-active:text-foreground dark:data-active:bg-card/85"
                    >
                      {tab}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>

              <div className="glass my-auto w-full max-w-sm rounded-3xl p-6">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-sm text-muted-foreground">
                    Order [REF]
                  </span>
                  <Badge variant="brand">Paid · in queue</Badge>
                </div>
                <p className="mt-5 text-sm text-muted-foreground">
                  You&apos;re sending
                </p>
                <p className="font-heading text-4xl leading-tight font-semibold tracking-tight">
                  [UNITS] Game Naira
                </p>
                <p className="mt-1 text-sm">
                  to <span className="font-semibold">[USERNAME]</span>
                </p>
                <Separator className="my-5 bg-foreground/10" />
                <div className="flex items-center justify-between gap-3">
                  <span className="text-2xl font-semibold">₦[PRICE]</span>
                  <Button variant="outline" className="border-transparent bg-card/85">
                    View receipt
                  </Button>
                </div>
              </div>

              <code className="self-start rounded-md bg-foreground/80 px-2.5 py-1 font-mono text-xs text-background">
                blur(22px) saturate(180%) · 1px inner highlight
              </code>
            </div>
          </div>
        </div>
      </section>

      {/* Tokens */}
      <section>
        <SectionHeading eyebrow="Tokens" title="Palette">
          Each chip is its token&apos;s background with its own foreground on
          top, so these change when you switch modes.
        </SectionHeading>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {swatches.map((s) => (
            <div key={s.name} className="flex flex-col gap-2">
              <div
                className="flex h-20 items-start rounded-xl border p-3 text-2xl font-medium"
                style={{ backgroundColor: `var(${s.bg})`, color: `var(${s.fg})` }}
              >
                Aa
              </div>
              <code className="font-mono text-xs">--{s.name}</code>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-6">
          {charts.map((c) => (
            <div key={c} className="flex items-center gap-3">
              <span
                className="size-10 rounded-lg"
                style={{ backgroundColor: `var(${c})` }}
              />
              <code className="font-mono text-xs">{c}</code>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-col gap-1.5 text-sm">
          <p>Foreground: headings and body</p>
          <p className="text-muted-foreground">Muted foreground: captions, helper text</p>
          <p>
            <a href="#" className="text-link underline underline-offset-4">
              Link: inline links, text actions
            </a>
          </p>
          <p className="text-destructive">Error: field errors</p>
        </div>
      </section>

      {/* Components */}
      <section>
        <SectionHeading eyebrow="Components" title="In context">
          A few shadcn components picking up the tokens.
        </SectionHeading>
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Send game cash</CardTitle>
              <CardDescription>
                Primary only for the one main action on the screen.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <Field>
                <FieldLabel htmlFor="username">Player username</FieldLabel>
                <Input id="username" placeholder="[USERNAME]" />
                <FieldDescription>
                  We&apos;ll check it before you pay.
                </FieldDescription>
              </Field>
              <Field orientation="horizontal">
                <Switch id="save" defaultChecked />
                <FieldLabel htmlFor="save">Save this player</FieldLabel>
              </Field>
            </CardContent>
            <CardFooter className="justify-end gap-2">
              <Button variant="ghost">Cancel</Button>
              <Button>Continue</Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Order status</CardTitle>
              <CardDescription>Badges, progress, tooltip and toast.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              <div className="flex flex-wrap gap-2">
                <Badge>Default</Badge>
                <Badge variant="secondary">Secondary</Badge>
                <Badge variant="brand">Brand</Badge>
                <Badge variant="outline">Outline</Badge>
                <Badge variant="destructive">Failed</Badge>
              </div>
              <Progress value={64} aria-label="Delivery progress" />
              <div className="flex flex-wrap items-center gap-2">
                <ToastDemo />
                <TooltipDemo />
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </main>
  )
}
