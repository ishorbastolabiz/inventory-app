const cad = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' })

// 123450 → "$1,234.50"
export function formatMoney(cents) {
  return cad.format(cents / 100)
}

// 1250 → "12.50": no $ sign or thousands separator. For the CSV file and price fields.
export function plainDollars(cents) {
  return (cents / 100).toFixed(2)
}

// Turns typed text like "1,234.50" or "$3" into cents. Returns null if it isn't a valid price.
export function parseMoney(text) {
  const clean = text.replace(/[$,\s]/g, '')
  if (!/^(\d+\.?\d{0,2}|\.\d{1,2})$/.test(clean)) return null
  return Math.round(Number(clean) * 100)
}
