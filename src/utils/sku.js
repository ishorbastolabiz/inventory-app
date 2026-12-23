// " abc1 " → "ABC1". An empty SKU becomes null, so many products can have none.
export function normalizeSku(text) {
  const clean = (text ?? '').trim().toUpperCase()
  return clean || null
}
