"use client"

import { useEffect, type RefObject } from "react"

/**
 * Marks the header with [data-scrolled] once the page has moved, so CSS can
 * add its border and shadow. Only sets a flag; styling stays in CSS.
 */
export function useHeaderScrollState(headerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const header = headerRef.current
    if (!header) return

    let frame = 0
    const update = () => {
      frame = 0
      header.toggleAttribute("data-scrolled", window.scrollY > 4)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener("scroll", schedule, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", schedule)
    }
  }, [headerRef])
}
