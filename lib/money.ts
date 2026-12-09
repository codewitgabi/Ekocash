/**
 * Money and unit formatting. Prices always arrive from the server in kobo;
 * the browser only formats them, it never computes a price.
 */

const nairaWhole = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  currencyDisplay: "narrowSymbol",
  maximumFractionDigits: 0,
})

const nairaWithKobo = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  currencyDisplay: "narrowSymbol",
  minimumFractionDigits: 2,
})

const units = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 })

/** 1100000 → "₦11,000"; 1100050 → "₦11,000.50" */
export function formatKobo(kobo: number): string {
  const naira = kobo / 100
  return kobo % 100 === 0 ? nairaWhole.format(naira) : nairaWithKobo.format(naira)
}

/** 25000 → "25,000" */
export function formatUnits(value: number): string {
  return units.format(value)
}
