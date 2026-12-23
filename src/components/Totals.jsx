import { formatMoney } from '../utils/money'
import { getStatus } from '../utils/status'

// Always covers all products, whatever the filters.
export default function Totals({ products }) {
  const low = products.filter((p) => getStatus(p) === 'low').length
  const out = products.filter((p) => getStatus(p) === 'out').length
  const value = products.reduce((sum, p) => sum + p.quantity * p.cost_cents, 0)

  return (
    <dl className="totals">
      <div className="total">
        <dt>Products</dt>
        <dd className="number">{products.length}</dd>
      </div>
      <div className="total total-low">
        <dt>Low</dt>
        <dd className="number">{low}</dd>
      </div>
      <div className="total total-out">
        <dt>Out</dt>
        <dd className="number">{out}</dd>
      </div>
      <div className="total">
        <dt>Stock value at cost</dt>
        <dd className="number">{formatMoney(value)}</dd>
      </div>
    </dl>
  )
}
