"use client"

import { FormMessage } from "@/components/common/FormMessage"
import { Button } from "@/components/ui/button"
import { FieldDescription, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import type { OrderLimits } from "@/lib/settings"

import { saveLimits } from "../actions"
import { SettingsField, formLevelError, nairaValue, useSettingsForm } from "./form-helpers"

/** Order caps customers see, and the rules that hold orders for review. Blank means no limit. */
export function LimitsForm({ limits }: { limits: OrderLimits }) {
  const { state, pending, onSubmit, inputProps } = useSettingsForm(saveLimits, "Limits saved")

  const money = (name: string, kobo: number | null) => (
    <InputGroup>
      <InputGroupAddon>
        <InputGroupText>₦</InputGroupText>
      </InputGroupAddon>
      <InputGroupInput
        {...inputProps(name, true)}
        defaultValue={nairaValue(kobo)}
        inputMode="decimal"
        autoComplete="off"
        placeholder="No limit"
        className="data"
      />
    </InputGroup>
  )

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6 rounded-lg border bg-card p-4">
      <FieldSet>
        <FieldLegend>Order caps</FieldLegend>
        <FieldDescription>Shown to customers on the packages page and checked before payment. Leave blank for no cap.</FieldDescription>
        <div className="grid gap-5 sm:grid-cols-3">
          <SettingsField name="firstOrderMax" label="First order" hint="A customer's first order." state={state}>
            {money("firstOrderMax", limits.firstOrderMaxKobo)}
          </SettingsField>
          <SettingsField name="perOrderMax" label="Any order" hint="Each order after that." state={state}>
            {money("perOrderMax", limits.perOrderMaxKobo)}
          </SettingsField>
          <SettingsField name="dailyMax" label="Per day" hint="Per customer, by Lagos day." state={state}>
            {money("dailyMax", limits.dailyMaxKobo)}
          </SettingsField>
        </div>
      </FieldSet>

      <FieldSet>
        <FieldLegend>Hold for review</FieldLegend>
        <FieldDescription>
          Paid orders that trip these wait in Risk review instead of being delivered automatically. Customers aren&apos;t told why.
        </FieldDescription>
        <SettingsField name="reviewOver" label="Orders above" hint="Blank to never hold an order for its size." state={state}>
          <div className="sm:max-w-56">{money("reviewOver", limits.reviewOverKobo)}</div>
        </SettingsField>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">Many orders in a short time</p>
          <div className="flex flex-wrap items-start gap-3">
            <SettingsField name="velocityOrders" label="More than" state={state} className="w-auto">
              <div className="flex items-center gap-2">
                <Input
                  {...inputProps("velocityOrders")}
                  defaultValue={limits.velocity?.maxOrders ?? ""}
                  inputMode="numeric"
                  autoComplete="off"
                  className="w-24 data"
                />
                <span className="text-sm text-muted-foreground">orders</span>
              </div>
            </SettingsField>
            <SettingsField name="velocityHours" label="Within" state={state} className="w-auto">
              <div className="flex items-center gap-2">
                <Input
                  {...inputProps("velocityHours")}
                  defaultValue={limits.velocity?.perHours ?? ""}
                  inputMode="numeric"
                  autoComplete="off"
                  className="w-24 data"
                />
                <span className="text-sm text-muted-foreground">hours</span>
              </div>
            </SettingsField>
          </div>
          <p className="text-sm text-muted-foreground">From the same customer. Leave both blank to turn this off.</p>
        </div>
      </FieldSet>

      <FormMessage>{formLevelError(state)}</FormMessage>
      <Button type="submit" loading={pending} className="self-start">
        Save limits
      </Button>
    </form>
  )
}
