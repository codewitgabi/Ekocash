/** The screenshot staff uploaded for an order delivered by hand, before delivery was automatic. */
export function ProofImage({ id }: { id: string }) {
  return (
    <a href={`/admin/proofs/${id}`} target="_blank" rel="noopener" className="block w-fit">
      {/* eslint-disable-next-line @next/next/no-img-element -- private, auth-checked image; not for the image optimiser */}
      <img src={`/admin/proofs/${id}`} alt="Screenshot of the in-game transfer" className="max-h-48 rounded-md border" />
    </a>
  )
}
