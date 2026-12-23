import { useEffect, useState } from 'react'

const SHOW_FOR_MS = 8000

// A short message with an optional Undo button. It waits while the pointer or keyboard focus
// is on it. `onClose` must be a stable function.
export default function UndoToast({ message, busy, onUndo, onClose }) {
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) return
    const timer = setTimeout(onClose, SHOW_FOR_MS)
    return () => clearTimeout(timer)
  }, [paused, onClose, message])

  return (
    <div
      className="toast"
      role="status"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span>{message}</span>
      {onUndo && (
        <button type="button" className="toast-undo" disabled={busy} onClick={onUndo}>
          Undo
        </button>
      )}
      <button type="button" className="toast-close" aria-label="Dismiss" onClick={onClose}>
        ×
      </button>
    </div>
  )
}
