"use client"

import { useRef } from "react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { useGSAP } from "@gsap/react"

gsap.registerPlugin(ScrollTrigger, useGSAP)

/**
 * Scroll-driven reveal for the how-it-works list: the cards rise in with a
 * stagger, then each card's illustration pieces animate once. Skipped
 * entirely when the user prefers reduced motion.
 */
export function StepsReveal({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  const ref = useRef<HTMLOListElement>(null)

  useGSAP(
    () => {
      const list = ref.current
      if (!list) return
      const mm = gsap.matchMedia()

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const steps = list.querySelectorAll<HTMLElement>("[data-step]")
        gsap.from(steps, {
          y: 56,
          opacity: 0,
          duration: 0.9,
          ease: "power3.out",
          stagger: 0.12,
          scrollTrigger: { trigger: list, start: "top 82%", once: true },
        })
        steps.forEach((step) => {
          gsap.from(step.querySelectorAll("[data-art-item]"), {
            y: 16,
            opacity: 0,
            scale: 0.9,
            duration: 0.6,
            ease: "back.out(1.7)",
            stagger: 0.09,
            delay: 0.25,
            scrollTrigger: { trigger: step, start: "top 75%", once: true },
          })
        })
      })

      return () => mm.revert()
    },
    { scope: ref }
  )

  return (
    <ol ref={ref} className={className}>
      {children}
    </ol>
  )
}
