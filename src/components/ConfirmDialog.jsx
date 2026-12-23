import Dialog from './Dialog'

export default function ConfirmDialog({ title, message, confirmLabel, busy, error, onConfirm, onCancel }) {
  return (
    <Dialog title={title} onClose={onCancel}>
      <p>{message}</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="dialog-actions">
        <button type="button" className="button" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="button button-danger" disabled={busy} onClick={onConfirm}>
          {busy ? 'Please wait…' : confirmLabel}
        </button>
      </div>
    </Dialog>
  )
}
