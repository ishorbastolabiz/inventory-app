export const STATUSES = {
  in: { label: 'In stock', className: 'badge-in' },
  low: { label: 'Low', className: 'badge-low' },
  out: { label: 'Out', className: 'badge-out' },
}

// Status is always worked out, never stored. Out wins over Low, so a level of 0 never shows Low.
export function getStatus(product) {
  if (product.quantity === 0) return 'out'
  if (product.quantity <= product.low_stock_level) return 'low'
  return 'in'
}
