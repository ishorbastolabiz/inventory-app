import { useCallback, useState } from 'react'
import { undoChange } from '../data/api'
import { CHANGE_TYPES } from '../utils/history'
import { signed } from '../utils/numbers'
import StockDialog from './StockDialog'
import UndoToast from './UndoToast'

function describe(entry, productName) {
  const what = entry.type === 'correction' ? 'Corrected' : CHANGE_TYPES[entry.type]
  return `${what} ${signed(entry.change)} · ${productName}. Now ${entry.quantity_after}.`
}

// The stock change dialog plus the "Undo" message that follows it.
// `onChange` gets every saved entry (including undos) so the screen can update.
// Returns `start(product, type)` to open the dialog and `ui` to render somewhere on the page.
export function useStockFlow(onChange) {
  const [dialog, setDialog] = useState(null) // { product, type }
  const [toast, setToast] = useState(null) // { message, entry? }
  const [busy, setBusy] = useState(false)

  const closeToast = useCallback(() => setToast(null), [])

  function handleDone(entry) {
    const name = dialog.product.name
    setDialog(null)
    setToast({ message: describe(entry, name), entry, name })
    onChange(entry)
  }

  async function handleUndo() {
    setBusy(true)
    try {
      const undo = await undoChange(toast.entry.id)
      setToast({ message: `Undone · ${toast.name}. Now ${undo.quantity_after}.` })
      onChange(undo)
    } catch (problem) {
      setToast({ message: problem.message })
    }
    setBusy(false)
  }

  const ui = (
    <>
      {dialog && (
        <StockDialog
          product={dialog.product}
          type={dialog.type}
          onDone={handleDone}
          onCancel={() => setDialog(null)}
        />
      )}
      {toast && (
        <UndoToast
          message={toast.message}
          busy={busy}
          onUndo={toast.entry ? handleUndo : null}
          onClose={closeToast}
        />
      )}
    </>
  )

  return { start: (product, type) => setDialog({ product, type }), ui }
}
