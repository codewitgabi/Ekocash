"use client"

import { useState } from "react"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { REFUND_TABS, type RefundTab } from "./tabs"

const LABELS: Record<RefundTab, string> = { pending: "Refund pending", refunded: "Refunded", disputed: "Disputed" }

/** The open tab is kept in the URL so it survives a reload or a shared link. */
export function RefundTabs({
  initial,
  counts,
  panels,
}: {
  initial: RefundTab
  counts: Record<RefundTab, number>
  panels: Record<RefundTab, React.ReactNode>
}) {
  const [tab, setTab] = useState(initial)
  return (
    <Tabs
      value={tab}
      onValueChange={(value) => {
        setTab(value as RefundTab)
        const url = new URL(window.location.href)
        url.searchParams.set("tab", String(value))
        window.history.replaceState(null, "", url)
      }}
      className="gap-4"
    >
      <TabsList>
        {REFUND_TABS.map((t) => (
          <TabsTrigger key={t} value={t}>
            {LABELS[t]}
            <span className="data ml-1.5 text-xs text-muted-foreground">{counts[t]}</span>
          </TabsTrigger>
        ))}
      </TabsList>
      {REFUND_TABS.map((t) => (
        <TabsContent key={t} value={t}>
          {panels[t]}
        </TabsContent>
      ))}
    </Tabs>
  )
}
