/**
 * The console's alert chime: two short tones made in the browser (no file to
 * load). Browsers only allow sound after the page has been clicked or typed
 * in, so the audio is unlocked on the first interaction. Browser only.
 */

const KEY = "ek-admin-alert-sound"

export function soundOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off"
  } catch {
    return true
  }
}

export function setSoundOn(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off")
  } catch {
    // Private mode: the chime stays on for this visit.
  }
}

let audio: AudioContext | null = null

/** Call once; the first click or key press anywhere lets the chime play later. */
export function unlockSoundOnInteraction() {
  const unlock = () => {
    try {
      audio ??= new AudioContext()
      void audio.resume()
    } catch {
      // No Web Audio: alerts stay silent.
    }
  }
  window.addEventListener("pointerdown", unlock, { once: true, capture: true })
  window.addEventListener("keydown", unlock, { once: true, capture: true })
}

export function playChime() {
  if (!audio || audio.state !== "running" || !soundOn()) return
  const start = audio.currentTime
  for (const [i, freq] of [880, 1318.5].entries()) {
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    const at = start + i * 0.16
    osc.type = "sine"
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(0.18, at + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.35)
    osc.connect(gain).connect(audio.destination)
    osc.start(at)
    osc.stop(at + 0.4)
  }
}
