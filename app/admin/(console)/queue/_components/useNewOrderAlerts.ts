"use client"

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"

import type { QueueOrder } from "@/lib/admin/queue-types"
import { formatUnits } from "@/lib/money"

const STORAGE_KEY = "ek_queue_alerts"

function readEnabled() {
  return window.localStorage.getItem(STORAGE_KEY) === "on"
}
function subscribeStorage(onChange: () => void) {
  window.addEventListener("storage", onChange)
  return () => window.removeEventListener("storage", onChange)
}

/** Two short rising tones. */
function chime(context: AudioContext) {
  const start = context.currentTime
  ;[660, 880].forEach((frequency, i) => {
    const osc = context.createOscillator()
    const gain = context.createGain()
    osc.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, start + i * 0.18)
    gain.gain.exponentialRampToValueAtTime(0.2, start + i * 0.18 + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + i * 0.18 + 0.16)
    osc.connect(gain).connect(context.destination)
    osc.start(start + i * 0.18)
    osc.stop(start + i * 0.18 + 0.17)
  })
}

/**
 * Sound + browser notification when a paid order arrives that this screen
 * hasn't seen before. Off until turned on (browsers only allow sound and
 * notifications after a click).
 */
export function useNewOrderAlerts(waiting: QueueOrder[]) {
  const stored = useSyncExternalStore(subscribeStorage, readEnabled, () => false)
  const [override, setOverride] = useState<boolean | null>(null)
  const enabled = override ?? stored
  const audio = useRef<AudioContext | null>(null)
  const seen = useRef<Set<string> | null>(null)

  const setEnabled = useCallback(async (on: boolean) => {
    window.localStorage.setItem(STORAGE_KEY, on ? "on" : "off")
    setOverride(on)
    if (!on) return
    audio.current ??= new AudioContext()
    await audio.current.resume()
    if ("Notification" in window && Notification.permission === "default") await Notification.requestPermission()
  }, [])

  // Turned on in an earlier visit: sound can start after the next click or key press.
  useEffect(() => {
    if (!enabled || audio.current) return
    const unlock = () => {
      audio.current ??= new AudioContext()
      void audio.current.resume()
    }
    window.addEventListener("pointerdown", unlock, { once: true })
    window.addEventListener("keydown", unlock, { once: true })
    return () => {
      window.removeEventListener("pointerdown", unlock)
      window.removeEventListener("keydown", unlock)
    }
  }, [enabled])

  useEffect(() => {
    const refs = new Set(waiting.map((order) => order.ref))
    const before = seen.current
    seen.current = refs
    if (!before || !enabled) return

    const fresh = waiting.filter((order) => !before.has(order.ref))
    if (fresh.length === 0) return
    if (audio.current?.state === "running") chime(audio.current)
    if (document.hidden && "Notification" in window && Notification.permission === "granted") {
      const first = fresh[0]
      new Notification(fresh.length === 1 ? "New paid order" : `${fresh.length} new paid orders`, {
        body: `${first.username} · ${formatUnits(first.units)}`,
        tag: "ek-queue",
      })
    }
  }, [waiting, enabled])

  return { enabled, setEnabled }
}
