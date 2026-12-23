export const CHANGE_TYPES = {
  opening: 'Opening stock',
  sold: 'Sold',
  received: 'Received',
  correction: 'Correction',
  undo: 'Undo',
}

// Only these can be undone, and only when they are the product's latest entry.
export const UNDOABLE_TYPES = ['sold', 'received', 'correction']

// `history` is newest first. Returns the entry that can be undone, or null.
export function undoableEntry(history) {
  const latest = history[0]
  return latest && UNDOABLE_TYPES.includes(latest.type) ? latest : null
}
