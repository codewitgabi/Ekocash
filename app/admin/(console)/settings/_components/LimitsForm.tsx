"use client"

import { FormMessage } from "@/components/common/FormMessage"
import { Button } from "@/components/ui/button"
import { FieldDescription, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import type { Currency } from "@/lib/money"
import type { OrderLimits } from "@/lib/settings"

import { saveLimits } from "../actions"
import { SettingsField, cediValue, formLevelError, nairaValue, useSettingsForm } from "./form-helpers"

/**
 * Order caps customers see, the rules that hold orders for review, and the
 * cedi rate. Naira and cedi orders have their own caps. Blank means no limit.
 */
export function LimitsForm({ limits, ghsRate }: { limits: OrderLimits; ghsRate: string | null }) {
  const { state, pending, onSubmit, inputProps } = useSettingsForm(saveLimits, "Limits saved")

  const money = (name: string, minor: number | null, currency: Currency = "NGN") => (
    <InputGroup>
      <InputGroupAddon>
        <InputGroupText>{currency === "GHS" ? "GH₵" : "₦"}</InputGroupText>
      </InputGroupAddon>
      <InputGroupInput
        {...inputProps(name, true)}
        defaultValue={currency === "GHS" ? cediValue(minor) : nairaValue(minor)}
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
        <FieldLegend>Cedi orders</FieldLegend>
        <FieldDescription>
          Customers can pay in Ghana cedis while a rate is set. Each package&apos;s cedi price is its naira price at this rate, rounded up
          to the next 50 pesewas. Orders keep the price they were placed at.
        </FieldDescription>
        <SettingsField
          name="ghsRate"
          label="Rate"
          hint="Naira for one cedi, up to 4 decimals. Leave blank to turn cedi orders off."
          state={state}
          className="sm:max-w-64"
        >
          <InputGroup>
            <InputGroupAddon>
              <InputGroupText>₦</InputGroupText>
            </InputGroupAddon>
            <InputGroupInput
              {...inputProps("ghsRate", true)}
              defaultValue={ghsRate ?? ""}
              inputMode="decimal"
              autoComplete="off"
              placeholder="Off"
              className="data"
            />
            <InputGroupAddon align="inline-end">
              <InputGroupText>per GH₵1</InputGroupText>
            </InputGroupAddon>
          </InputGroup>
        </SettingsField>
      </FieldSet>

      <FieldSet>
        <FieldLegend>Order caps</FieldLegend>
        <FieldDescription>
          Shown to customers on the packages page and checked before payment. Naira and cedi orders each have their own caps, and a day
          counts each currency separately. Leave blank for no cap.
        </FieldDescription>
        <CapRow label="Naira orders">
          <SettingsField name="firstOrderMax" label="First order" hint="A customer's first order." state={state}>
            {money("firstOrderMax", limits.firstOrderMaxKobo)}
          </SettingsField>
          <SettingsField name="perOrderMax" label="Any order" hint="Each order after that." state={state}>
            {money("perOrderMax", limits.perOrderMaxKobo)}
          </SettingsField>
          <SettingsField name="dailyMax" label="Per day" hint="Per customer, by Lagos day." state={state}>
            {money("dailyMax", limits.dailyMaxKobo)}
          </SettingsField>
        </CapRow>
        <CapRow label="Cedi orders">
          <SettingsField name="firstOrderMaxGhs" label="First order" state={state}>
            {money("firstOrderMaxGhs", limits.firstOrderMaxPesewas, "GHS")}
          </SettingsField>
          <SettingsField name="perOrderMaxGhs" label="Any order" state={state}>
            {money("perOrderMaxGhs", limits.perOrderMaxPesewas, "GHS")}
          </SettingsField>
          <SettingsField name="dailyMaxGhs" label="Per day" state={state}>
            {money("dailyMaxGhs", limits.dailyMaxPesewas, "GHS")}
          </SettingsField>
        </CapRow>
      </FieldSet>

      <FieldSet>
        <FieldLegend>Hold for review</FieldLegend>
        <FieldDescription>
          Paid orders that trip these wait in Risk review instead of being delivered automatically. Customers aren&apos;t told why.
        </FieldDescription>
        <div className="grid gap-5 sm:max-w-md sm:grid-cols-2">
          <SettingsField name="reviewOver" label="Naira orders above" hint="Blank to never hold one for its size." state={state}>
            {money("reviewOver", limits.reviewOverKobo)}
          </SettingsField>
          <SettingsField name="reviewOverGhs" label="Cedi orders above" hint="The same, for cedi orders." state={state}>
            {money("reviewOverGhs", limits.reviewOverPesewas, "GHS")}
          </SettingsField>
        </div>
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

/** One currency's three caps, under a small heading. */
function CapRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <div className="grid gap-5 sm:grid-cols-3">{children}</div>
    </div>
  )
}
