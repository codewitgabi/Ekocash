"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Kbd } from "@/components/ui/kbd"
import { PROOF_REF_MAX, type QueueOrder } from "@/lib/admin/queue-types"
import { formatUnits } from "@/lib/money"
import { shrinkImage } from "@/lib/shrink-image"

import { deliver, type QueueActionResult } from "../actions"

type Errors = { proof?: string; units?: string }

/** Proof of the transfer and the amount actually sent, then Mark delivered. */
export function ProofForm({
  formRef,
  order,
  pending,
  run,
}: {
  formRef: React.RefObject<HTMLFormElement | null>
  order: QueueOrder
  pending: boolean
  run: (action: () => Promise<QueueActionResult>, success?: string) => Promise<boolean>
}) {
  const [errors, setErrors] = useState<Errors>({})
  const [preparing, setPreparing] = useState(false)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const proofRef = String(data.get("proofRef") ?? "").trim()
    const image = data.get("proofImage")
    const hasImage = image instanceof File && image.size > 0
    const units = String(data.get("unitsSent") ?? "").replace(/[\s,]/g, "")

    // Quick checks here; the server checks again.
    const next: Errors = {}
    if (!proofRef && !hasImage) next.proof = "Add the in-game transaction ID or a screenshot."
    if (!/^\d+$/.test(units)) next.units = "Enter the amount you sent, in digits."
    else if (Number(units) !== order.units)
      next.units = `You must send exactly ${formatUnits(order.units)}. If you sent a different amount, mark it failed and explain.`
    setErrors(next)
    if (next.proof || next.units) return

    if (hasImage) {
      setPreparing(true)
      try {
        data.set("proofImage", await shrinkImage(image))
      } catch {
        setErrors({ proof: "We couldn't read that screenshot. Try another image, or use the transaction ID." })
        return
      } finally {
        setPreparing(false)
      }
    }
    data.set("ref", order.ref)
    data.set("expectedUnits", String(order.units))
    const ok = await run(() => deliver(data), "Marked delivered")
    if (ok) form.reset()
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field data-invalid={errors.proof ? true : undefined}>
        <FieldLabel htmlFor="proofRef">In-game transaction ID</FieldLabel>
        <Input
          id="proofRef"
          name="proofRef"
          maxLength={PROOF_REF_MAX}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          className="h-10 data"
          aria-invalid={errors.proof ? true : undefined}
          aria-describedby="proof-hint"
        />
        <FieldLabel htmlFor="proofImage" className="mt-2">
          Screenshot <span className="font-normal text-muted-foreground">(optional with an ID)</span>
        </FieldLabel>
        <Input id="proofImage" name="proofImage" type="file" accept="image/png,image/jpeg,image/webp" className="h-10" />
        {errors.proof ? (
          <FieldError id="proof-hint">{errors.proof}</FieldError>
        ) : (
          <FieldDescription id="proof-hint">At least one of these is needed.</FieldDescription>
        )}
      </Field>

      <Field data-invalid={errors.units ? true : undefined}>
        <FieldLabel htmlFor="unitsSent">Game Naira you sent</FieldLabel>
        <Input
          id="unitsSent"
          name="unitsSent"
          inputMode="numeric"
          autoComplete="off"
          className="h-10 data"
          aria-invalid={errors.units ? true : undefined}
          aria-describedby={errors.units ? "units-error" : undefined}
        />
        {errors.units && <FieldError id="units-error">{errors.units}</FieldError>}
      </Field>

      <Button type="submit" loading={pending || preparing} className="w-full">
        Mark delivered
        <Kbd className="ml-1 hidden lg:inline-flex">D</Kbd>
      </Button>
    </form>
  )
}
