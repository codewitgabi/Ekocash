"use client"

import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { RESOLVE_NOTE_MAX, TX_REF_MAX } from "@/lib/admin/delivery-types"

export type ResolveDraft = { result: "sent" | "not_sent"; txRef: string; note: string }

const CHOICES = [
  { value: "sent", title: "It was sent", hint: "You found it in the game. It's marked delivered." },
  { value: "not_sent", title: "It wasn't sent", hint: "Nothing arrived. The system sends it again, or puts it on hold." },
] as const

/** The two answers, and the reference or note that goes with the chosen one. */
export function ResolveFields({ draft, onChange }: { draft: ResolveDraft; onChange: (draft: ResolveDraft) => void }) {
  return (
    <div className="flex flex-col gap-5">
      <FieldSet>
        <FieldLegend variant="label">Did it arrive in the game?</FieldLegend>
        <RadioGroup
          value={draft.result}
          onValueChange={(value) => onChange({ ...draft, result: value as ResolveDraft["result"] })}
          className="gap-3"
        >
          {CHOICES.map((choice) => (
            <div key={choice.value} className="flex items-start gap-3">
              <RadioGroupItem id={`resolve-${choice.value}`} value={choice.value} className="mt-0.5" />
              <Label htmlFor={`resolve-${choice.value}`} className="flex flex-col items-start gap-0.5 font-normal">
                <span className="font-medium">{choice.title}</span>
                <span className="text-muted-foreground">{choice.hint}</span>
              </Label>
            </div>
          ))}
        </RadioGroup>
      </FieldSet>

      {draft.result === "sent" ? (
        <Field>
          <FieldLabel htmlFor="resolve-tx-ref">In-game transaction reference</FieldLabel>
          <Input
            id="resolve-tx-ref"
            value={draft.txRef}
            onChange={(event) => onChange({ ...draft, txRef: event.target.value })}
            maxLength={TX_REF_MAX}
            required
            autoComplete="off"
            spellCheck={false}
            className="data"
            aria-describedby="resolve-tx-ref-hint"
          />
          <FieldDescription id="resolve-tx-ref-hint">Copy it from the float account&apos;s transfer history.</FieldDescription>
        </Field>
      ) : (
        <Field>
          <FieldLabel htmlFor="resolve-note">Note (optional)</FieldLabel>
          <Textarea
            id="resolve-note"
            value={draft.note}
            onChange={(event) => onChange({ ...draft, note: event.target.value })}
            maxLength={RESOLVE_NOTE_MAX}
            rows={3}
          />
        </Field>
      )}
    </div>
  )
}
