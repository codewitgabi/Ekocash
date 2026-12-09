import { getPackages, koboPerThousand } from "@/lib/packages"

import { PriceCalculatorBox } from "./PriceCalculatorBox"

/** Server half of the calculator: every figure is priced here, not in the browser. */
export async function PriceCalculator() {
  const packages = await getPackages()
  const options = packages
    .filter((pkg) => pkg.available)
    .map((pkg) => ({ id: pkg.id, name: pkg.name, units: pkg.units, priceKobo: pkg.priceKobo, perThousandKobo: koboPerThousand(pkg) }))

  if (options.length === 0) return null
  return <PriceCalculatorBox options={options} defaultId={options[0].id} />
}
