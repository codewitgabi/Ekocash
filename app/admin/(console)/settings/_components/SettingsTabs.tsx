"use client"

import { useState } from "react"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { SETTINGS_TABS, type SettingsTab } from "./tabs"

const LABELS: Record<SettingsTab, string> = { packages: "Packages", limits: "Limits", operations: "Operations", content: "Content" }

/** Sections as tabs; the open tab is kept in the URL so it survives a reload or a shared link. */
export function SettingsTabs({ initial, panels }: { initial: SettingsTab; panels: Record<SettingsTab, React.ReactNode> }) {
  // Controlled: after a save the page re-renders with ?tab= in the URL, which would change an uncontrolled default.
  const [tab, setTab] = useState(initial)
  return (
    <Tabs
      value={tab}
      onValueChange={(value) => {
        setTab(value as SettingsTab)
        const url = new URL(window.location.href)
        url.searchParams.set("tab", String(value))
        window.history.replaceState(null, "", url)
      }}
      className="gap-4"
    >
      <TabsList>
        {SETTINGS_TABS.map((tab) => (
          <TabsTrigger key={tab} value={tab}>
            {LABELS[tab]}
          </TabsTrigger>
        ))}
      </TabsList>
      {SETTINGS_TABS.map((tab) => (
        <TabsContent key={tab} value={tab} className="max-w-3xl">
          {panels[tab]}
        </TabsContent>
      ))}
    </Tabs>
  )
}
