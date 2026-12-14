"use client"

import Link from "next/link"

import { FormMessage } from "@/components/common/FormMessage"
import { Button } from "@/components/ui/button"
import { FieldDescription, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import type { DeliverySettings } from "@/lib/admin/settings"

import { saveDelivery } from "../actions"
import { SettingsField, formLevelError, useSettingsForm } from "./form-helpers"

/**
 * How automatic delivery sends, retries and gives up, the low-float warning, and the delivery time shown on the site.
 * `values` is null until these have been saved once; the fields then start empty.
 */
export function DeliveryForm({ values, siteDeliveryTimeText }: { values: DeliverySettings | null; siteDeliveryTimeText: string }) {
  const { state, pending, onSubmit, inputProps } = useSettingsForm(saveDelivery, "Delivery settings saved")

  const number = (name: string, value: number | undefined, unit: string, label: string, hint: string) => (
    <SettingsField name={name} label={label} hint={hint} state={state}>
      <div className="flex items-center gap-2">
        <Input
          {...inputProps(name, true)}
          defaultValue={value?.toLocaleString("en-NG") ?? ""}
          inputMode="numeric"
          autoComplete="off"
          className="w-28 data"
        />
        <span className="text-sm text-muted-foreground">{unit}</span>
      </div>
    </SettingsField>
  )

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={onSubmit} className="flex flex-col gap-6 rounded-lg border bg-card p-4">
        {!values && <p className="text-sm text-pretty text-warning">These haven&apos;t been saved yet. Fill them in and save.</p>}
        <FieldSet>
          <FieldLegend>Sending</FieldLegend>
          <FieldDescription>How the system sends each paid order, and when it stops trying.</FieldDescription>
          <div className="grid gap-5 sm:grid-cols-2">
            {number(
              "timeoutSeconds",
              values?.timeoutSeconds,
              "seconds",
              "Send timeout",
              "A send with no reply by then is marked unconfirmed."
            )}
            {number(
              "maxAttempts",
              values?.maxAttempts,
              "attempts",
              "Most attempts per order",
              "After the last one, the order is refunded."
            )}
          </div>
          <SettingsField
            name="retrySchedule"
            label="Retry waits"
            hint="Seconds to wait before each retry, separated by commas, like 30, 120, 600. One per retry, so at most one fewer than the attempts."
            state={state}
          >
            <Input
              {...inputProps("retrySchedule", true)}
              defaultValue={values?.retryScheduleSeconds.join(", ") ?? ""}
              autoComplete="off"
              className="data sm:max-w-72"
            />
          </SettingsField>
        </FieldSet>

        <FieldSet>
          <FieldLegend>Safety</FieldLegend>
          <div className="grid gap-5 sm:grid-cols-2">
            {number(
              "autoPauseAfterFailures",
              values?.autoPauseAfterFailures,
              "failures in a row",
              "Pause delivery after",
              "Orders still go through and wait until an admin resumes delivery."
            )}
            {number("refundAfterMinutes", values?.refundAfterMinutes, "minutes", "Refund if not delivered within", "Counted from payment.")}
            {number(
              "lowFloatUnits",
              values?.lowFloatUnits,
              "Game Naira",
              "Low-float warning below",
              "Available in one account. Its card is marked low and admins get an alert."
            )}
          </div>
        </FieldSet>

        <SettingsField
          name="deliveryTimeText"
          label="Delivery time on the site"
          hint="Finishes “Delivered automatically, …”, like “usually within 2 minutes of payment”. Keep it to what the system always manages."
          state={state}
        >
          <Input
            {...inputProps("deliveryTimeText", true)}
            defaultValue={values?.deliveryTimeText ?? siteDeliveryTimeText}
            maxLength={80}
            autoComplete="off"
          />
        </SettingsField>

        <FormMessage>{formLevelError(state)}</FormMessage>
        <Button type="submit" loading={pending} className="self-start">
          Save delivery settings
        </Button>
      </form>
      <p className="text-sm text-muted-foreground">
        To pause or resume delivery, use the{" "}
        <Link href="/admin/deliveries" className="underline underline-offset-4">
          Deliveries
        </Link>{" "}
        page or the{" "}
        <Link href="/admin" className="underline underline-offset-4">
          Overview
        </Link>
        .
      </p>
    </div>
  )
}
