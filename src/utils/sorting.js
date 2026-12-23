export const SORTS = {
  'name': 'Name (A–Z)',
  'name-desc': 'Name (Z–A)',
  'qty': 'Quantity (low to high)',
  'qty-desc': 'Quantity (high to low)',
}

const byName = (a, b) => a.name.localeCompare(b.name)

// Compare functions for each sort. Equal quantities fall back to name order.
export const SORTERS = {
  'name': byName,
  'name-desc': (a, b) => byName(b, a),
  'qty': (a, b) => a.quantity - b.quantity || byName(a, b),
  'qty-desc': (a, b) => b.quantity - a.quantity || byName(a, b),
}
