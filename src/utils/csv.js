import { plainDollars } from './money'
import { getStatus, STATUSES } from './status'

const COLUMNS = [
  'Name',
  'SKU',
  'Category',
  'Supplier',
  'Quantity',
  'Low-stock level',
  'Status',
  'Cost price',
  'Sell price',
  'Stock value at cost',
]

// One CSV cell. Text starting with = + - @ (or a tab or line break) gets a ' in front so Excel
// shows it as text instead of running it as a formula. Cells with commas, quotes or line breaks
// are wrapped in quotes, with any quotes inside doubled.
function cell(value) {
  let text = value == null ? '' : String(value)
  if (typeof value === 'string' && /^[=+\-@\t\r\n]/.test(text)) text = `'${text}`
  if (/[",\r\n]/.test(text)) text = `"${text.replaceAll('"', '""')}"`
  return text
}

export function productsToCsv(products) {
  const rows = products.map((p) => [
    p.name,
    p.sku ?? '',
    p.category,
    p.supplier ?? '',
    p.quantity,
    p.low_stock_level,
    STATUSES[getStatus(p)].label,
    plainDollars(p.cost_cents),
    plainDollars(p.price_cents),
    plainDollars(p.quantity * p.cost_cents),
  ])
  return [COLUMNS, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')
}

// Starts a download in the browser. The BOM at the start makes Excel read accents (é) correctly.
export function downloadCsv(filename, csv) {
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
