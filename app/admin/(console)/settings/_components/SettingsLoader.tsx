import { PageHeader } from "@/components/admin/PageHeader"
import { requireStaff } from "@/lib/admin/session"
import { getAdminPackages, getAdminSettings } from "@/lib/admin/settings"

import { ContentForm } from "./ContentForm"
import { DeliveryForm } from "./DeliveryForm"
import { LimitsForm } from "./LimitsForm"
import { PackagesSection } from "./PackagesSection"
import { SettingsTabs } from "./SettingsTabs"
import { parseSettingsTab } from "./tabs"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

/** Packages, limits, delivery and content. Admins only. */
export async function SettingsLoader({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff(["admin"])
  const initial = parseSettingsTab((await searchParams).tab)
  const [settings, packages] = await Promise.all([getAdminSettings(), getAdminPackages()])

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6">
      <PageHeader title="Settings" description="Changes go live on the shop as soon as you save." />
      <SettingsTabs
        initial={initial}
        panels={{
          packages: <PackagesSection packages={packages} />,
          limits: <LimitsForm limits={settings.limits} ghsRate={settings.ghsRate} />,
          delivery: <DeliveryForm values={settings.delivery} siteDeliveryTimeText={settings.deliveryTimeText} />,
          content: (
            <ContentForm
              values={{
                registeredName: settings.registeredName,
                cacNo: settings.cacNo,
                supportEmail: settings.supportEmail,
                supportReplyTime: settings.supportReplyTime,
                notice: settings.notice ?? "",
              }}
            />
          ),
        }}
      />
    </div>
  )
}
