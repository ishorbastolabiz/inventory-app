import { formatDateTime } from '../utils/dates'
import { CHANGE_TYPES } from '../utils/history'
import { signed } from '../utils/numbers'

// `history` is newest first. `undoable` is the entry that can be undone, or null.
export default function HistoryList({ history, undoable, undoBusy, onUndo }) {
  if (history.length === 0) return <p className="muted">No stock changes yet.</p>

  function label(entry) {
    if (entry.type !== 'undo') return CHANGE_TYPES[entry.type]
    const original = history.find((h) => h.id === entry.reverses_id)
    return original ? `Undo of ${CHANGE_TYPES[original.type]}` : 'Undo'
  }

  return (
    <ol className="history">
      {history.map((entry) => (
        <li key={entry.id} className={`history-item history-${entry.type}`}>
          <div className="history-what">
            <strong>{label(entry)}</strong>
            <span className="muted">{formatDateTime(entry.created_at)}</span>
            {entry.note && <span className="history-note">{entry.note}</span>}
          </div>
          <div className="history-numbers">
            <span className={`number history-change ${entry.change < 0 ? 'minus' : 'plus'}`}>
              {signed(entry.change)}
            </span>
            <span className="muted number">→ {entry.quantity_after}</span>
          </div>
          {undoable?.id === entry.id && (
            <button type="button" className="link-button history-undo" disabled={undoBusy} onClick={onUndo}>
              Undo
            </button>
          )}
        </li>
      ))}
    </ol>
  )
}
