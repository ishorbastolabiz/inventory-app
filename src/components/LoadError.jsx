export default function LoadError({ error, onRetry }) {
  return (
    <div className="error" role="alert">
      <p>{error.message}</p>
      <button type="button" className="link-button" onClick={onRetry}>
        Try again
      </button>
    </div>
  )
}
