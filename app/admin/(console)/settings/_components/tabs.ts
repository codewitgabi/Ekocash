/** Settings sections, in tab order. Plain module: shared by the server loader and the client tabs. */
export const SETTINGS_TABS = ["packages", "limits", "operations", "content"] as const
export type SettingsTab = (typeof SETTINGS_TABS)[number]

export function parseSettingsTab(value: unknown): SettingsTab {
  return SETTINGS_TABS.find((tab) => tab === value) ?? "packages"
}
