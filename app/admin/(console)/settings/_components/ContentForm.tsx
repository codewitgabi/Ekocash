"use client"

import { FormMessage } from "@/components/common/FormMessage"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

import { saveContent } from "../actions"
import { SettingsField, formLevelError, useSettingsForm } from "./form-helpers"

type Values = { registeredName: string; cacNo: string; supportEmail: string; supportReplyTime: string; notice: string }

/** "[CAC_NO]" and the like: fixture placeholders that must be replaced before launch. */
const isPlaceholder = (value: string) => /^\[.*\]$/.test(value.trim())

/** Business details in the footer and legal pages, support contact, and the site banner. */
export function ContentForm({ values }: { values: Values }) {
  const { state, pending, onSubmit, inputProps } = useSettingsForm(saveContent, "Content saved")
  const placeholders = (["registeredName", "cacNo", "supportEmail", "supportReplyTime"] as const).filter((key) =>
    isPlaceholder(values[key])
  )
  const value = (key: keyof Values) => (isPlaceholder(values[key]) ? "" : values[key])

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6 rounded-lg border bg-card p-4">
      {placeholders.length > 0 && (
        <Alert>
          <AlertDescription>Some details still show placeholders on the site. Fill them in before launch.</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <SettingsField
          name="registeredName"
          label="Registered business name"
          hint="As on the CAC certificate. Shown in the footer and legal pages."
          state={state}
        >
          <Input
            {...inputProps("registeredName", true)}
            defaultValue={value("registeredName")}
            maxLength={120}
            autoComplete="organization"
          />
        </SettingsField>
        <SettingsField name="cacNo" label="CAC number" hint="Like RC 1234567." state={state}>
          <Input {...inputProps("cacNo", true)} defaultValue={value("cacNo")} maxLength={20} autoComplete="off" className="data" />
        </SettingsField>
        <SettingsField name="supportEmail" label="Support email" hint="Customers write here; it's on every page." state={state}>
          <Input
            {...inputProps("supportEmail", true)}
            defaultValue={value("supportEmail")}
            type="email"
            maxLength={120}
            autoComplete="off"
          />
        </SettingsField>
        <SettingsField
          name="supportReplyTime"
          label="Reply time"
          hint="Finishes “We usually reply …” on the support page, like “within 2 hours”."
          state={state}
        >
          <Input {...inputProps("supportReplyTime", true)} defaultValue={value("supportReplyTime")} maxLength={80} autoComplete="off" />
        </SettingsField>
      </div>

      <SettingsField
        name="notice"
        label="Banner message"
        hint="Shown above every shop page, e.g. a delay notice. Leave blank for no banner."
        state={state}
      >
        <Textarea {...inputProps("notice", true)} defaultValue={values.notice} rows={2} maxLength={160} />
      </SettingsField>

      <FormMessage>{formLevelError(state)}</FormMessage>
      <Button type="submit" loading={pending} className="self-start">
        Save content
      </Button>
    </form>
  )
}
