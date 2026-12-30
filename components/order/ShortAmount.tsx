/**
 * An amount shown short ("5B") where space is tight. Screen readers get the
 * full figure, and hovering shows it.
 */
export function ShortAmount({ short, full, className }: { short: string; full: string; className?: string }) {
  if (short === full) return <span className={className}>{full}</span>
  return (
    <span title={full} className={className}>
      <span aria-hidden="true">{short}</span>
      <span className="sr-only">{full}</span>
    </span>
  )
}
