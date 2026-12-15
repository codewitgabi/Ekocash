import Link from "next/link"
import { redirect } from "next/navigation"
import { AppWindowIcon, ChevronLeftIcon, ListChecksIcon } from "lucide-react"

import { LinkTabs } from "@/components/admin/LinkTabs"
import { PageHeader } from "@/components/admin/PageHeader"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { getPopupRules, getPopups } from "@/lib/admin/popups"
import { requireStaff } from "@/lib/admin/session"

import { parsePage } from "../../_components/deliveries-href"
import { DeliveriesPager } from "../../_components/DeliveriesPager"
import { PopupCard } from "./PopupCard"
import { RuleCard } from "./RuleCard"
import { RuleDialog } from "./RuleDialog"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const PAGE = "/admin/deliveries/popups"
const popupsHref = (page: number) => (page > 1 ? `${PAGE}?page=${page}` : PAGE)

/** Pop-ups the game agent met while sending, and the rules for closing them. Admins only. */
export async function PopupsLoader({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff(["admin"])
  const params = await searchParams
  const showRules = params.tab === "rules"
  const [popups, rules] = await Promise.all([getPopups(showRules ? 1 : parsePage(params.page)), getPopupRules()])
  const pageCount = Math.max(1, Math.ceil(popups.total / popups.pageSize))
  if (popups.items.length === 0 && popups.page > pageCount) redirect(popupsHref(pageCount))

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6">
      <Link href="/admin/deliveries" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeftIcon aria-hidden="true" className="size-4" />
        Deliveries
      </Link>
      <PageHeader
        title="Pop-ups"
        description="What the game showed while orders were being sent. One the system doesn't know can stop a send until a rule says how to close it."
        actions={<RuleDialog trigger="Add a rule" title="Add a pop-up rule" />}
      />
      <LinkTabs
        label="Pop-ups and rules"
        tabs={[
          { href: PAGE, label: "Seen in the game", count: popups.total, active: !showRules },
          { href: `${PAGE}?tab=rules`, label: "Rules", count: rules.length, active: showRules },
        ]}
      />

      {showRules ? (
        rules.length > 0 ? (
          <div className="flex flex-col gap-3">
            {rules.map((rule) => (
              <RuleCard key={rule.id} rule={rule} />
            ))}
          </div>
        ) : (
          <Nothing
            icon={<ListChecksIcon />}
            title="No rules yet"
            description="Make one from a pop-up the system met, or add one yourself. It's used from the next send."
          />
        )
      ) : popups.items.length > 0 ? (
        <>
          <div className="flex flex-col gap-3">
            {popups.items.map((popup) => (
              <PopupCard key={popup.id} popup={popup} />
            ))}
          </div>
          <DeliveriesPager page={popups.page} pageCount={pageCount} href={popupsHref} />
        </>
      ) : (
        <Nothing
          icon={<AppWindowIcon />}
          title="No pop-ups so far"
          description="Pop-ups met while sending show up here. Ones not seen for 90 days are removed."
        />
      )}
    </div>
  )
}

function Nothing({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <Empty className="rounded-lg border py-12">
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon}</EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}
