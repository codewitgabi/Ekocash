"use client"

import "./globals.css"

import { ErrorContent } from "@/components/common/ErrorContent"

/**
 * The root layout itself failed. This replaces the whole document, so it
 * brings its own <html>, <body> and styles; the theme follows the device.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body className="flex min-h-svh flex-col antialiased">
        <title>Something went wrong</title>
        <main className="flex flex-1 items-center">
          <ErrorContent error={error} retry={retry} />
        </main>
      </body>
    </html>
  )
}
