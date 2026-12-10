import { PageHeader } from "@/components/admin/PageHeader"
import { requireStaff } from "@/lib/admin/session"
import { getAdminPackages, getAdminSettings } from "@/lib/admin/settings"

import { ShopStatusCard } from "../../_components/ShopStatusCard"
import { ContentForm } from "./ContentForm"
import { LimitsForm } from "./LimitsForm"
import { OperationsForm } from "./OperationsForm"
import { PackagesSection } from "./PackagesSection"
import { SettingsTabs } from "./SettingsTabs"
import { parseSettingsTab } from "./tabs"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

/** Packages, limits, operations and content. Admins only. */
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
          limits: <LimitsForm limits={settings.limits} />,
          operations: (
            <div className="flex flex-col gap-4">
              <ShopStatusCard closure={settings.closure} hoursLabel={settings.hoursLabel} />
              <OperationsForm
                values={{
                  opensAt: settings.opensAt,
                  closesAt: settings.closesAt,
                  lowFloatUnits: settings.lowFloatUnits,
                  deliveryPromise: settings.deliveryPromise,
                }}
              />
            </div>
          ),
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
