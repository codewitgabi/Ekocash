"use client"

import { useEffect, useState, useTransition } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { BellIcon, ChevronsUpDownIcon, LogOutIcon } from "lucide-react"
import { useTheme } from "next-themes"

import { Logo, LogoIcon } from "@/components/brand/Logo"
import { THEME_OPTIONS } from "@/components/layout/ThemeToggle"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"
import { onOpenNotificationSettings } from "@/lib/admin/console-events"
import { navFor } from "@/lib/admin/nav"
import { disablePush } from "@/lib/admin/push-client"
import { ROLE_LABELS, type StaffRole } from "@/lib/admin/roles"

import { signOut } from "../actions"
import { NotificationSettings } from "./NotificationSettings"

/** Stop this device's alerts before signing out, but never hold the sign-out up for long. */
const forgetThisDevice = () => Promise.race([disablePush().catch(() => undefined), new Promise((resolve) => setTimeout(resolve, 3000))])

type SidebarStaff = { name: string; email: string; role: StaffRole }

/** Console navigation for this role, shop status, and the staff menu. */
export function AdminSidebar({
  brandName,
  staff,
  shopClosed,
  counts,
}: {
  brandName: string
  staff: SidebarStaff
  shopClosed: boolean
  /** Waiting items per nav link, e.g. { "/admin/review": 2 }. Refreshed whenever the page is. */
  counts: Record<string, number>
}) {
  const pathname = usePathname()
  const { setOpenMobile } = useSidebar()
  const isActive = (href: string) => (href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`))

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2 px-1 group-data-[collapsible=icon]:px-0">
          <Link
            href="/admin"
            className="flex min-w-0 items-center gap-2 rounded-md outline-none group-data-[collapsible=icon]:hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Logo label={brandName} className="h-5" />
            <span className="text-xs font-medium text-muted-foreground">Admin</span>
          </Link>
          <Link href="/admin" aria-label={`${brandName} Admin`} className="hidden rounded-md group-data-[collapsible=icon]:block">
            <LogoIcon label={`${brandName} Admin`} className="size-8" />
          </Link>
          <SidebarTrigger className="ml-auto hidden md:inline-flex" />
        </div>
        <div
          className="flex items-center gap-2 rounded-md px-2 py-1 text-xs text-muted-foreground group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
          title={shopClosed ? "Shop closed" : "Shop open"}
        >
          <span
            aria-hidden="true"
            className={shopClosed ? "size-2 shrink-0 rounded-full bg-warning" : "size-2 shrink-0 rounded-full bg-success"}
          />
          <span className="group-data-[collapsible=icon]:sr-only">{shopClosed ? "Shop closed" : "Shop open"}</span>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {navFor(staff.role).map(({ href, label, icon: Icon }) => (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton
                    isActive={isActive(href)}
                    tooltip={label}
                    render={<Link href={href} aria-current={isActive(href) ? "page" : undefined} onClick={() => setOpenMobile(false)} />}
                  >
                    <Icon />
                    <span>{label}</span>
                  </SidebarMenuButton>
                  {counts[href] > 0 && (
                    <SidebarMenuBadge>
                      {counts[href]}
                      <span className="sr-only"> waiting</span>
                    </SidebarMenuBadge>
                  )}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <StaffMenu staff={staff} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}

function StaffMenu({ staff }: { staff: SidebarStaff }) {
  const [pending, startTransition] = useTransition()
  const [alertsOpen, setAlertsOpen] = useState(false)
  const { theme, setTheme } = useTheme()
  const getsAlerts = staff.role !== "reporting"
  // Other parts of the console (the queue) can open the settings too.
  useEffect(() => onOpenNotificationSettings(() => setAlertsOpen(true)), [])

  return (
    <SidebarMenu>
      {getsAlerts && <NotificationSettings role={staff.role} open={alertsOpen} onOpenChange={setAlertsOpen} />}
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger render={<SidebarMenuButton size="lg" aria-label={`${staff.name}, account menu`} />}>
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-md bg-brand text-sm font-semibold text-brand-foreground uppercase"
            >
              {staff.name.charAt(0)}
            </span>
            <span className="grid min-w-0 flex-1 text-left leading-tight">
              <span className="truncate text-sm font-medium">{staff.name}</span>
              <span className="truncate text-xs text-muted-foreground">{ROLE_LABELS[staff.role]}</span>
            </span>
            <ChevronsUpDownIcon className="ml-auto size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-60">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="truncate font-normal text-muted-foreground">{staff.email}</DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>Theme</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={theme} onValueChange={(value) => setTheme(String(value))}>
                {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
                  <DropdownMenuRadioItem key={value} value={value} closeOnClick>
                    <Icon />
                    {label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            {getsAlerts && (
              <DropdownMenuItem onClick={() => setAlertsOpen(true)}>
                <BellIcon />
                Notifications
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  await forgetThisDevice()
                  await signOut()
                })
              }
            >
              <LogOutIcon />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
