import { getPackage } from "@/lib/packages"

import { UnavailableToast } from "./UnavailableToast"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

/** After a sold-out package bounced someone here (?unavailable=id), says why. */
export async function UnavailableNotice({ searchParams }: { searchParams: SearchParams }) {
  const { unavailable } = await searchParams
  if (typeof unavailable !== "string") return null

  const pkg = await getPackage(unavailable)
  return <UnavailableToast name={pkg?.name ?? null} />
}
