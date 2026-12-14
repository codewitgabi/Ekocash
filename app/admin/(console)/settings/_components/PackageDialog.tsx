"use client"

import { useState } from "react"
import { PlusIcon } from "lucide-react"

import { FormMessage } from "@/components/common/FormMessage"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import type { StoredPackage } from "@/lib/packages"

import { savePackageAction } from "../actions"
import { SettingsField, formLevelError, nairaValue, useSettingsForm } from "./form-helpers"

/** Add a package (pkg null) or edit one. */
export function PackageDialog({ pkg }: { pkg: StoredPackage | null }) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant={pkg ? "ghost" : "default"} size="sm" />}>
        {pkg ? (
          <>
            Edit<span className="sr-only"> {pkg.name}</span>
          </>
        ) : (
          <>
            <PlusIcon data-icon="inline-start" />
            Add package
          </>
        )}
      </DialogTrigger>
      <DialogContent>
        {/* Mounted only while open, so each opening starts from the saved values with no old error. */}
        <PackageForm pkg={pkg} onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

function PackageForm({ pkg, onSaved }: { pkg: StoredPackage | null; onSaved: () => void }) {
  const [active, setActive] = useState(pkg?.active ?? true)
  const { state, pending, onSubmit, inputProps } = useSettingsForm(
    savePackageAction.bind(null, pkg?.id ?? null),
    pkg ? "Package saved" : "Package added",
    onSaved
  )

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>{pkg ? `Edit ${pkg.name}` : "Add a package"}</DialogTitle>
        <DialogDescription>
          {pkg
            ? "Orders already placed keep the price they were placed at."
            : "It shows in the shop as soon as you add it, unless you untick Show in the shop."}
        </DialogDescription>
      </DialogHeader>

      <SettingsField name="name" label="Name" state={state}>
        <Input {...inputProps("name")} defaultValue={pkg?.name} maxLength={30} autoComplete="off" />
      </SettingsField>

      <div className="grid gap-5 sm:grid-cols-2">
        <SettingsField name="units" label="Game Naira" state={state}>
          <Input
            {...inputProps("units")}
            defaultValue={pkg?.units.toLocaleString("en-NG")}
            inputMode="numeric"
            autoComplete="off"
            className="data"
          />
        </SettingsField>
        <SettingsField name="price" label="Price" state={state}>
          <InputGroup>
            <InputGroupAddon>
              <InputGroupText>₦</InputGroupText>
            </InputGroupAddon>
            <InputGroupInput
              {...inputProps("price")}
              defaultValue={pkg ? nairaValue(pkg.priceKobo) : ""}
              inputMode="decimal"
              autoComplete="off"
              className="data"
            />
          </InputGroup>
        </SettingsField>
      </div>

      <SettingsField name="tag" label="Label" hint="Moves from any package that has it now." state={state}>
        <NativeSelect {...inputProps("tag", true)} defaultValue={pkg?.tag ?? ""}>
          <NativeSelectOption value="">None</NativeSelectOption>
          <NativeSelectOption value="popular">Popular</NativeSelectOption>
          <NativeSelectOption value="best-value">Best value</NativeSelectOption>
        </NativeSelect>
      </SettingsField>

      <div className="flex items-start gap-3">
        {active && <input type="hidden" name="active" value="on" />}
        <Checkbox
          id={`package-active-${pkg?.id ?? "new"}`}
          checked={active}
          onCheckedChange={(checked) => setActive(checked === true)}
          className="mt-0.5"
        />
        <Label htmlFor={`package-active-${pkg?.id ?? "new"}`} className="flex flex-col items-start gap-0.5 font-normal">
          <span className="font-medium">Show in the shop</span>
          <span className="text-muted-foreground">Hidden packages can&apos;t be bought, even from an old link.</span>
        </Label>
      </div>

      <FormMessage>{formLevelError(state)}</FormMessage>
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" loading={pending}>
          {pkg ? "Save package" : "Add package"}
        </Button>
      </DialogFooter>
    </form>
  )
}
