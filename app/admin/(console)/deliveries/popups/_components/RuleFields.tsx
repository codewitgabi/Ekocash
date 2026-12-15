"use client"

import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldDescription, FieldError, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { POPUP_CLASSES, POPUP_ORIGINS, RULE_NAME_MAX, type PopupRuleBody } from "@/lib/admin/popup-types"

import type { RuleFormState } from "../actions"

const STEPS = [
  ["button:Not now", "press the button with exactly that label"],
  ["close_button", "press its X"],
  ["neutral", "press Close, Not now or a similar button"],
  ["backdrop", "click outside it"],
  ["escape", "press Escape"],
  ["wait:3000", "wait that many milliseconds"],
  ["accept or dismiss", "for a browser dialog"],
  ["close_page", "for a new tab"],
]

/** Keys under "More ways to recognise it", which opens when one is filled in or at fault. */
const EXTRA = ["text_all", "roles", "data_slot", "origins"] as const

type ListKey = "text_any" | "text_all" | "buttons_any" | "roles" | "plan"

/** A rule's fields, one per key of the agent's format. Lists take one entry per line. */
export function RuleFields({ initial, state }: { initial?: PopupRuleBody; state: RuleFormState }) {
  const list = (name: ListKey, label: string, hint: string) => (
    <RuleField name={name} label={label} hint={hint} state={state}>
      <Textarea {...wiring(name, state)} rows={2} defaultValue={initial?.[name]?.join("\n")} spellCheck={false} />
    </RuleField>
  )
  const showExtra = EXTRA.some((key) => key === state.field || initial?.[key]?.length)

  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        <RuleField name="name" label="Name" hint="Short and unique, like weekend_promo." state={state}>
          <Input
            {...wiring("name", state)}
            defaultValue={initial?.name}
            maxLength={RULE_NAME_MAX}
            autoComplete="off"
            spellCheck={false}
            className="data"
          />
        </RuleField>
        <RuleField name="classification" label="What it is" hint="Safe to close is for adverts and notices." state={state}>
          <NativeSelect {...wiring("classification", state)} defaultValue={initial?.classification ?? "SAFE_TO_DISMISS"}>
            {POPUP_CLASSES.map((c) => (
              <NativeSelectOption key={c.value} value={c.value}>
                {c.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </RuleField>
      </div>

      <RuleField name="description" label="Note (optional)" hint="For other admins." state={state}>
        <Input {...wiring("description", state)} defaultValue={initial?.description} maxLength={300} autoComplete="off" />
      </RuleField>

      <FieldSet>
        <FieldLegend>How to recognise it</FieldLegend>
        <FieldDescription>Fill in at least one. A pop-up has to match every one you fill in.</FieldDescription>
        {list("text_any", "It says any of these", "One phrase per line. Capitals don't matter.")}
        {list("buttons_any", "It has one of these buttons", "One exact label per line.")}
        <details open={showExtra || undefined}>
          <summary className="w-fit cursor-pointer text-sm text-muted-foreground hover:text-foreground">More ways to recognise it</summary>
          <div className="mt-4 flex flex-col gap-5">
            {list("text_all", "It says all of these", "One phrase per line.")}
            {list("roles", "Its role is one of these", "One per line, like dialog. It's in the pop-up's details.")}
            <RuleField name="data_slot" label="Its data-slot is" hint="It's in the pop-up's details." state={state}>
              <Input {...wiring("data_slot", state)} defaultValue={initial?.data_slot ?? ""} autoComplete="off" spellCheck={false} />
            </RuleField>
            <FieldSet>
              <FieldLegend variant="label">Where it appears</FieldLegend>
              <div className="flex flex-wrap gap-x-5 gap-y-3">
                {POPUP_ORIGINS.map((origin) => (
                  <Label key={origin.value} className="font-normal">
                    <Checkbox name="origins" value={origin.value} defaultChecked={(initial?.origins ?? ["dom"]).includes(origin.value)} />
                    {origin.label}
                  </Label>
                ))}
              </div>
              {state.field === "origins" && <FieldError>{state.error}</FieldError>}
            </FieldSet>
          </div>
        </details>
      </FieldSet>

      <FieldSet>
        <FieldLegend>How to close it</FieldLegend>
        {list(
          "plan",
          "Steps, in order",
          "One per line. Leave blank to name the pop-up without closing it; it then still stops sends. Buttons that send, pay or confirm are refused."
        )}
        <details>
          <summary className="w-fit cursor-pointer text-sm text-muted-foreground hover:text-foreground">Steps you can use</summary>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            {STEPS.map(([step, meaning]) => (
              <div key={step} className="contents">
                <dt className="data">{step}</dt>
                <dd className="text-muted-foreground">{meaning}</dd>
              </div>
            ))}
          </dl>
        </details>
      </FieldSet>
    </>
  )
}

/** id, name and the aria links to this field's hint or error. */
function wiring(name: string, state: RuleFormState) {
  const invalid = state.field === name
  return {
    id: `rule-${name}`,
    name,
    "aria-invalid": invalid || undefined,
    "aria-describedby": `rule-${name}-${invalid ? "error" : "hint"}`,
  }
}

type RuleFieldProps = { name: string; label: string; hint: string; state: RuleFormState; children: React.ReactNode }

function RuleField({ name, label, hint, state, children }: RuleFieldProps) {
  const invalid = state.field === name
  return (
    <Field data-invalid={invalid || undefined}>
      <FieldLabel htmlFor={`rule-${name}`}>{label}</FieldLabel>
      {children}
      {invalid ? (
        <FieldError id={`rule-${name}-error`}>{state.error}</FieldError>
      ) : (
        <FieldDescription id={`rule-${name}-hint`}>{hint}</FieldDescription>
      )}
    </Field>
  )
}
