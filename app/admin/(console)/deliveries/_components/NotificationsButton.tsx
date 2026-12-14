"use client"

import { BellIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { openNotificationSettings } from "@/lib/admin/console-events"

/** Opens this device's alert settings, which live in the sidebar's staff menu. */
export function NotificationsButton() {
  return (
    <Button variant="outline" size="sm" onClick={openNotificationSettings}>
      <BellIcon data-icon="inline-start" />
      Notifications
    </Button>
  )
}
