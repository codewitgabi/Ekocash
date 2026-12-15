import { Screenshot } from "@/components/admin/Screenshot"
import { Badge } from "@/components/ui/badge"
import { isSensitive, popupClassLabel, popupOriginLabel, suggestRule, type Popup } from "@/lib/admin/popup-types"
import { formatDateTime } from "@/lib/dates"
import { cn } from "@/lib/utils"

import { RuleDialog } from "./RuleDialog"

/** One pop-up the agent met: what it said, whether a rule covers it, and the details a rule can match on. */
export function PopupCard({ popup }: { popup: Popup }) {
  const sensitive = isSensitive(popup)
  const needsRule = popup.rule === null && !sensitive
  const headingId = `popup-${popup.id}`
  const facts = [
    ["Appeared", popupOriginLabel(popup.origin)],
    ["Kind", popup.kind],
    ["Role", popup.role],
    ["Label", popup.ariaLabel],
    ["data-slot", popup.dataSlot],
    ["Why", popup.reason],
  ].filter(([, value]) => value)

  return (
    <article
      aria-labelledby={headingId}
      className={cn("flex flex-col gap-3 rounded-lg border bg-card p-4 text-sm", needsRule && "border-warning/60")}
    >
      <div className="flex flex-wrap items-center gap-2">
        {needsRule && (
          <Badge variant="outline" className="bg-warning-soft text-warning">
            No rule
          </Badge>
        )}
        <Badge variant="secondary">{popupClassLabel(popup.classification)}</Badge>
        {popup.blocking && <Badge variant="outline">Blocked the page</Badge>}
        <span className="text-xs text-muted-foreground">
          Seen {popup.seenCount === 1 ? "once" : `${popup.seenCount} times`}, last {formatDateTime(popup.lastSeen)}
          {popup.seenCount > 1 && <>, first {formatDateTime(popup.firstSeen)}</>}
        </span>
      </div>

      <h2 id={headingId} className="max-w-prose font-medium [overflow-wrap:anywhere] whitespace-pre-line">
        {popup.text || popup.ariaLabel || "A pop-up with no text"}
      </h2>

      {popup.buttons.length > 0 && (
        <p className="flex flex-wrap items-center gap-1.5">
          <span className="text-muted-foreground">Buttons</span>
          {popup.buttons.map((label, i) => (
            <span key={`${label}-${i}`} className="rounded-md border px-2 py-0.5">
              {label}
            </span>
          ))}
        </p>
      )}

      {popup.rule ? (
        <p className="text-muted-foreground">
          Handled by the rule <span className="data text-foreground">{popup.rule}</span>
        </p>
      ) : (
        sensitive && (
          <p className="max-w-prose text-pretty text-muted-foreground">
            The system leaves {popup.classification === "SECURITY_RELATED" ? "security" : "transaction"} pop-ups alone, so there&apos;s no
            rule to make. If it keeps stopping sends, check the game account yourself.
          </p>
        )
      )}

      <details>
        <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">Details</summary>
        <div className="mt-2 flex flex-col gap-3">
          <dl className="grid grid-cols-[minmax(5rem,auto)_1fr] gap-x-4 gap-y-1">
            {facts.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="min-w-0 [overflow-wrap:anywhere]">{value}</dd>
              </div>
            ))}
          </dl>
          {popup.outerHtml && (
            <pre className="max-h-64 overflow-auto rounded bg-muted p-2 text-xs [overflow-wrap:anywhere] whitespace-pre-wrap">
              <code>{popup.outerHtml}</code>
            </pre>
          )}
        </div>
      </details>

      {(needsRule || popup.hasScreenshot) && (
        <div className="flex flex-wrap items-start gap-2">
          {needsRule && <RuleDialog trigger="Make a rule" title="Make a rule for this pop-up" initial={suggestRule(popup)} />}
          {popup.hasScreenshot && (
            <Screenshot src={`/admin/screenshots/popups/${encodeURIComponent(popup.id)}`} alt="The pop-up in the game" />
          )}
        </div>
      )}
    </article>
  )
}
