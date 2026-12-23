import { useState } from 'react'
import { recordCorrection, recordStockChange } from '../data/api'
import { parseWholeNumber, signed } from '../utils/numbers'
import Dialog from './Dialog'
import Field from './Field'

const TITLES = { sold: 'Sold', received: 'Received', correction: 'Correct the count' }

// Asks for the amount (or, for a correction, the counted quantity) and an optional note.
// type is "sold", "received" or "correction". Calls onDone with the saved history entry.
export default function StockDialog({ product, type, onDone, onCancel }) {
  const isCorrection = type === 'correction'
  const [amount, setAmount] = useState(isCorrection ? String(product.quantity) : '1')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const value = parseWholeNumber(amount, isCorrection ? 0 : 1)
  const difference = isCorrection && value !== null ? value - product.quantity : null

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (value === null) {
      setError(isCorrection ? 'Enter a whole number, 0 or more.' : 'Enter a whole number above 0.')
      return
    }
    if (type === 'sold' && value > product.quantity) {
      setError(`Only ${product.quantity} in stock.`)
      return
    }
    if (difference === 0) {
      setError(`The quantity is already ${value}.`)
      return
    }
    setBusy(true)
    try {
      const entry = isCorrection
        ? await recordCorrection(product.id, value, note)
        : await recordStockChange(product.id, type, value, note)
      onDone(entry)
    } catch (problem) {
      setError(problem.message)
      setBusy(false)
    }
  }

  return (
    <Dialog title={`${TITLES[type]}: ${product.name}`} onClose={onCancel}>
      <form className="stack" onSubmit={submit} noValidate>
        <p className="muted">In stock now: <strong className="number">{product.quantity}</strong></p>
        <Field
          label={isCorrection ? 'Counted quantity' : 'Amount'}
          hint={
            difference !== null && difference !== 0
              ? `Change: ${signed(difference)}`
              : isCorrection
                ? 'Type what you counted. The difference is saved.'
                : null
          }
        >
          <input
            type="text"
            inputMode="numeric"
            autoFocus
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            onFocus={(e) => e.target.select()}
          />
        </Field>
        <Field label="Note (optional)">
          <input type="text" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
        </Field>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="dialog-actions">
          <button type="button" className="button" onClick={onCancel}>
            Cancel
          </button>
          <button className="button button-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
