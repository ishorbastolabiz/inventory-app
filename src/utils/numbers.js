// Turns typed text into a whole number of at least `min`. Returns null if it isn't one.
export function parseWholeNumber(text, min = 0) {
  const clean = String(text).trim()
  if (!/^\d+$/.test(clean)) return null
  const value = Number(clean)
  return value >= min ? value : null
}

// 3 → "+3", -3 → "−3" (a real minus sign, easier to read).
export function signed(change) {
  return change > 0 ? `+${change}` : `−${Math.abs(change)}`
}
