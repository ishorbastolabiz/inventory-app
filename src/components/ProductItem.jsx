import { Link } from 'react-router-dom'
import { formatMoney } from '../utils/money'
import StatusBadge from './StatusBadge'

// One product: a table-like row on wide screens, a card on phones (see .product in index.css).
export default function ProductItem({ product, onStock }) {
  return (
    <li className="product">
      <div className="product-main">
        <Link to={`/products/${product.id}`} className="product-name">
          {product.name}
        </Link>
        <span className="product-meta">
          {product.category}
          {product.sku && <> · {product.sku}</>}
        </span>
      </div>
      <div className="product-qty">
        <span className="number">{product.quantity}</span>
        <span className="product-qty-label">in stock</span>
      </div>
      <div className="product-status">
        <StatusBadge product={product} />
      </div>
      <div className="product-price number">{formatMoney(product.price_cents)}</div>
      <div className="product-actions">
        <button
          type="button"
          className="button button-small"
          disabled={product.quantity === 0}
          onClick={() => onStock(product, 'sold')}
          aria-label={`Sold: ${product.name}`}
        >
          − Sold
        </button>
        <button
          type="button"
          className="button button-small"
          onClick={() => onStock(product, 'received')}
          aria-label={`Received: ${product.name}`}
        >
          + Received
        </button>
      </div>
    </li>
  )
}
