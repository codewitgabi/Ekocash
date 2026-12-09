"use client"

import { useEffect, useRef } from "react"
import { useRouter } from "next/navigation"

import { toast } from "@/components/ui/toast"

/** Shows the "sold out" toast once, then drops the query from the URL. */
export function UnavailableToast({ name }: { name: string | null }) {
  const router = useRouter()
  const shown = useRef(false)

  useEffect(() => {
    if (shown.current) return
    shown.current = true
    toast.add({
      title: name ? `${name} is sold out right now` : "That package isn't available",
      description: "Pick another package below. Sold-out packages come back soon.",
    })
    router.replace("/packages", { scroll: false })
  }, [name, router])

  return null
}
