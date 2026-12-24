/**
 * Project a growth index (start year = 100) by compounding a CAGR.
 * `cagr` is a percentage, as a number or text such as "32" or "32%".
 * A CAGR that cannot be read, and also a CAGR of 0, falls back to 20%.
 */
export function projectGrowth(cagr, startYear, years = 5) {
  const rate = parseFloat(cagr) || 20

  return Array.from({ length: years }, (_, i) => ({
    year: startYear + i,
    growth: parseFloat((Math.pow(1 + rate / 100, i) * 100).toFixed(1)),
  }))
}
