import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ConfirmDialog from '../components/ConfirmDialog'
import HistoryList from '../components/HistoryList'
import LoadError from '../components/LoadError'
import Loading from '../components/Loading'
import StatusBadge from '../components/StatusBadge'
import { useStockFlow } from '../components/useStockFlow'
import { deleteProduct, getProduct, undoChange } from '../data/api'
import { undoableEntry } from '../utils/history'
import { formatMoney } from '../utils/money'
import { useLoad } from '../utils/useLoad'

export default function ProductPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const load = useCallback(() => getProduct(id), [id])
  const { data, error, loading, retry, reload } = useLoad(load)
  const stock = useStockFlow(() => reload())
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  if (loading) return <Loading />
  if (error) return <LoadError error={error} onRetry={retry} />
  if (!data) {
    return (
      <div className="empty">
        <h1>Product not found</h1>
        <p className="muted">It may have been deleted.</p>
        <Link to="/products">Back to products</Link>
      </div>
    )
  }

  const { product, history } = data
  const undoable = undoableEntry(history)
  const profit = product.price_cents - product.cost_cents

  async function handleUndo() {
    setActionError('')
    setBusy(true)
    try {
      await undoChange(undoable.id)
      await reload()
    } catch (problem) {
      setActionError(problem.message)
    }
    setBusy(false)
  }

  async function handleDelete() {
    setActionError('')
    setBusy(true)
    try {
      await deleteProduct(product.id)
      navigate('/products', { replace: true })
    } catch (problem) {
      setActionError(problem.message)
      setBusy(false)
    }
  }

  return (
    <>
      <Link to="/products" className="back">
        ← Products
      </Link>
      <div className="page-head">
        <div>
          <h1>{product.name}</h1>
          <p className="muted">
            {product.category}
            {product.sku && <> · SKU {product.sku}</>}
            {product.supplier && <> · {product.supplier}</>}
          </p>
        </div>
        <div className="page-head-actions">
          <Link to={`/products/${product.id}/edit`} className="button">
            Edit
          </Link>
          <button type="button" className="button button-danger-outline" onClick={() => setConfirming(true)}>
            Delete
          </button>
        </div>
      </div>

      {actionError && !confirming && <p className="error" role="alert">{actionError}</p>}

      <section className="stock-card">
        <div className="stock-now">
          <span className="stock-number number">{product.quantity}</span>
          <span className="muted">in stock</span>
          <StatusBadge product={product} />
        </div>
        <div className="stock-actions">
          <button
            type="button"
            className="button"
            disabled={product.quantity === 0}
            onClick={() => stock.start(product, 'sold')}
          >
            − Sold
          </button>
          <button type="button" className="button" onClick={() => stock.start(product, 'received')}>
            + Received
          </button>
          <button type="button" className="button" onClick={() => stock.start(product, 'correction')}>
            Correction
          </button>
        </div>
      </section>

      <dl className="details">
        <div>
          <dt>Cost price</dt>
          <dd className="number">{formatMoney(product.cost_cents)}</dd>
        </div>
        <div>
          <dt>Sell price</dt>
          <dd className="number">{formatMoney(product.price_cents)}</dd>
        </div>
        <div>
          <dt>Profit per item</dt>
          <dd className={`number ${profit < 0 ? 'negative' : ''}`}>{formatMoney(profit)}</dd>
        </div>
        <div>
          <dt>Stock value at cost</dt>
          <dd className="number">{formatMoney(product.quantity * product.cost_cents)}</dd>
        </div>
        <div>
          <dt>Low-stock level</dt>
          <dd className="number">{product.low_stock_level}</dd>
        </div>
      </dl>
      {profit < 0 && (
        <p className="warning">The sell price is below cost, so each sale loses money.</p>
      )}

      <section className="section">
        <h2>Stock history</h2>
        <HistoryList history={history} undoable={undoable} undoBusy={busy} onUndo={handleUndo} />
      </section>

      {confirming && (
        <ConfirmDialog
          title={`Delete ${product.name}?`}
          message="This permanently deletes the product and its whole stock history. It can’t be undone."
          confirmLabel="Delete for good"
          busy={busy}
          error={actionError}
          onConfirm={handleDelete}
          onCancel={() => {
            setConfirming(false)
            setActionError('')
          }}
        />
      )}
      {stock.ui}
    </>
  )
}
