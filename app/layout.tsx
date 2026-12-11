import type { Metadata, Viewport } from "next";
import { Geist_Mono, Newsreader } from "next/font/google";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

// Variable font: the opsz axis lets large headings use Newsreader's display cut
// and small text its text cut (font-optical-sizing is auto by default).
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  axes: ["opsz"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const TITLE = "Ekocash · Game cash, delivered to your username";
const DESCRIPTION =
  "Buy Game Naira and get it delivered to your in-game username by real people. Pay by card, USSD or bank transfer.";

/**
 * What a shared link shows (WhatsApp, X, Facebook, Slack…) and how the site
 * looks on a home screen. The share image, icons and favicon are files in
 * app/ (opengraph-image.png, twitter-image.png, icon.svg, apple-icon.png,
 * favicon.ico); the manifest is app/manifest.ts.
 */
export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "Ekocash",
  openGraph: {
    type: "website",
    siteName: "Ekocash",
    locale: "en_NG",
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
  appleWebApp: { title: "Ekocash", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

/** The browser bar's colour follows the theme: ivory by day, charcoal by night. */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FBF7F4" },
    { media: "(prefers-color-scheme: dark)", color: "#141413" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${newsreader.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <TooltipProvider>
            <Toaster>{children}</Toaster>
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
