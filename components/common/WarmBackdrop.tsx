/** Warm glows and film grain for the dark panels (home hero, sign-in panel). */
export function WarmBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_85%_10%,rgb(217_119_87/0.35),transparent_65%),radial-gradient(60%_60%_at_0%_100%,rgb(107_79_59/0.55),transparent_70%)]" />
      <div className="bg-grain absolute inset-0 opacity-[0.07] mix-blend-overlay" />
    </div>
  )
}
