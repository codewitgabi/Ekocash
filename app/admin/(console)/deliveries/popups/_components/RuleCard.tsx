import { ConfirmActionDialog } from "@/components/admin/ConfirmActionDialog"
import { Badge } from "@/components/ui/badge"
import { planStepLabel, popupClassLabel, popupOriginLabel, type PopupRule } from "@/lib/admin/popup-types"
import { formatDateTime } from "@/lib/dates"

import { deleteRule } from "../actions"
import { RuleActiveSwitch } from "./RuleActiveSwitch"
import { RuleDialog } from "./RuleDialog"

const quoted = (values: string[]) => values.map((value) => `“${value}”`)

/** A rule in words: how the pop-up is recognised and what the agent does about it. */
export function RuleCard({ rule: saved }: { rule: PopupRule }) {
  const { id, name, rule, active } = saved
  const headingId = `rule-${id}`
  const matches: [string, string | null | undefined][] = [
    ["Says any of", rule.text_any && quoted(rule.text_any).join(" or ")],
    ["Says all of", rule.text_all && quoted(rule.text_all).join(" and ")],
    ["Has the button", rule.buttons_any && quoted(rule.buttons_any).join(" or ")],
    ["Role", rule.roles?.join(" or ")],
    ["data-slot", rule.data_slot],
    ["Appears", rule.origins?.map(popupOriginLabel).join(" or ")],
  ]

  return (
    <article aria-labelledby={headingId} className="flex flex-col gap-3 rounded-lg border bg-card p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h2 id={headingId} className="data font-medium [overflow-wrap:anywhere]">
            {name}
          </h2>
          <Badge variant="secondary">{popupClassLabel(rule.classification)}</Badge>
        </div>
        <RuleActiveSwitch id={id} name={name} active={active} />
      </div>

      {rule.description && <p className="max-w-prose text-pretty">{rule.description}</p>}

      <dl className="grid grid-cols-[minmax(6rem,auto)_1fr] gap-x-4 gap-y-1">
        {matches
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="min-w-0 [overflow-wrap:anywhere]">{value}</dd>
            </div>
          ))}
        <dt className="text-muted-foreground">Then</dt>
        <dd>
          {rule.plan?.length ? (
            <ol className="list-inside list-decimal">
              {rule.plan.map((step, i) => (
                <li key={`${step}-${i}`}>{planStepLabel(step)}</li>
              ))}
            </ol>
          ) : (
            "Leave it open"
          )}
        </dd>
      </dl>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          Changed {formatDateTime(saved.updatedAt)} by {saved.updatedByName ?? "a former staff member"}
        </p>
        <div className="flex gap-2">
          <RuleDialog trigger="Edit" title={`Edit ${name}`} id={id} initial={rule} active={active} />
          <ConfirmActionDialog
            trigger="Delete"
            triggerVariant="outline"
            title={`Delete ${name}?`}
            description="The system stops using it from the next send. To keep it for later, turn it off instead."
            confirm="Delete rule"
            success="Rule deleted"
            destructive
            action={deleteRule.bind(null, id)}
          />
        </div>
      </div>
    </article>
  )
}
