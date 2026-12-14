"use client"

import { FormMessage } from "@/components/common/FormMessage"
import { Button } from "@/components/ui/button"
import { FieldDescription, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

import { saveOperations } from "../actions"
import { SettingsField, formLevelError, useSettingsForm } from "./form-helpers"

type Values = { opensAt: string; closesAt: string; lowFloatUnits: number | null; deliveryPromise: string }

/** Delivery hours, the low-float warning, and the delivery promise on the home page. */
export function OperationsForm({ values }: { values: Values }) {
  const { state, pending, onSubmit, inputProps } = useSettingsForm(saveOperations, "Operations saved")

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6 rounded-lg border bg-card p-4">
      <FieldSet>
        <FieldLegend>Delivery hours</FieldLegend>
        <FieldDescription>
          Every day, Lagos time. Outside these hours customers can still order; they&apos;re told when delivery starts.
        </FieldDescription>
        <div className="flex flex-wrap gap-5">
          <SettingsField name="opensAt" label="Opens" state={state} className="w-40">
            <Input {...inputProps("opensAt")} type="time" defaultValue={values.opensAt} />
          </SettingsField>
          <SettingsField name="closesAt" label="Closes" state={state} className="w-40">
            <Input {...inputProps("closesAt")} type="time" defaultValue={values.closesAt} />
          </SettingsField>
        </div>
      </FieldSet>

      <SettingsField
        name="lowFloatUnits"
        label="Low-float warning below"
        hint="Game Naira available in one account. Its card is marked low on the overview and the float page."
        state={state}
      >
        <Input
          {...inputProps("lowFloatUnits", true)}
          defaultValue={values.lowFloatUnits?.toLocaleString("en-NG") ?? ""}
          inputMode="numeric"
          autoComplete="off"
          className="data sm:max-w-56"
        />
      </SettingsField>

      <SettingsField
        name="deliveryPromise"
        label="Delivery promise"
        hint="Under the delivery hours on the home page. Keep it to what you can always do."
        state={state}
      >
        <Textarea {...inputProps("deliveryPromise", true)} defaultValue={values.deliveryPromise} rows={3} maxLength={200} />
      </SettingsField>

      <FormMessage>{formLevelError(state)}</FormMessage>
      <Button type="submit" loading={pending} className="self-start">
        Save operations
      </Button>
    </form>
  )
}
