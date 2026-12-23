import { Link, useSearchParams } from 'react-router-dom'
import LoadError from '../components/LoadError'
import Loading from '../components/Loading'
import ProductFilters from '../components/ProductFilters'
import ProductItem from '../components/ProductItem'
import Totals from '../components/Totals'
import { useStockFlow } from '../components/useStockFlow'
import { listProducts } from '../data/api'
import { productsToCsv, downloadCsv } from '../utils/csv'
import { todayStamp } from '../utils/dates'
import { SORTERS, SORTS } from '../utils/sorting'
import { getStatus } from '../utils/status'
import { useLoad } from '../utils/useLoad'

function applyFilters(products, { q, category, status, sort }) {
  const search = q.trim().toLowerCase()
  return products
    .filter((p) => !search || p.name.toLowerCase().includes(search) || p.sku?.toLowerCase().includes(search))
    .filter((p) => !category || p.category === category)
    .filter((p) => !status || getStatus(p) === status)
    .toSorted(SORTERS[sort])
}

export default function ProductsPage() {
  const { data: products, error, loading, retry, setData } = useLoad(listProducts)
  // Filters live in the address, so they are kept when going to a product and back.
  const [params, setParams] = useSearchParams()
  const filters = {
    q: params.get('q') ?? '',
    category: params.get('category') ?? '',
    status: params.get('status') ?? '',
    sort: SORTS[params.get('sort')] ? params.get('sort') : 'name',
  }
  const filtersOn = Boolean(filters.q || filters.category || filters.status)

  const stock = useStockFlow((entry) =>
    setData((list) =>
      list.map((p) => (p.id === entry.product_id ? { ...p, quantity: entry.quantity_after } : p)),
    ),
  )

  const shown = products ? applyFilters(products, filters) : []

  function changeFilter(key, value) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value && !(key === 'sort' && value === 'name')) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )
  }

  function clearFilters() {
    setParams(filters.sort === 'name' ? {} : { sort: filters.sort }, { replace: true })
  }

  function exportCsv() {
    downloadCsv(`corner-basket-products-${todayStamp()}.csv`, productsToCsv(shown))
  }

  return (
    <>
      <div className="page-head">
        <h1>Products</h1>
        {products?.length > 0 && (
          <div className="page-head-actions">
            <button type="button" className="button" onClick={exportCsv} disabled={shown.length === 0}>
              Export CSV
            </button>
            <Link to="/products/new" className="button button-primary">
              + Add product
            </Link>
          </div>
        )}
      </div>

      {loading && <Loading />}
      {error && <LoadError error={error} onRetry={retry} />}

      {products && products.length === 0 && (
        <div className="empty">
          <h2>Welcome! Add your first product</h2>
          <p className="muted">
            Start with something you sell every day. You’ll see how many you have and when it’s running low.
          </p>
          <Link to="/products/new" className="button button-primary">
            + Add product
          </Link>
        </div>
      )}

      {products && products.length > 0 && (
        <>
          <Totals products={products} />
          <ProductFilters filters={filters} onChange={changeFilter} onClear={clearFilters} filtersOn={filtersOn} />
          {filtersOn && (
            <p className="muted showing" role="status">
              Showing {shown.length} of {products.length} products
            </p>
          )}
          {shown.length === 0 ? (
            <p className="empty muted">No products match. Try another search or clear the filters.</p>
          ) : (
            <ul className="products">
              <li className="products-head" aria-hidden="true">
                <span>Product</span>
                <span>Quantity</span>
                <span>Status</span>
                <span>Sell price</span>
                <span />
              </li>
              {shown.map((p) => (
                <ProductItem key={p.id} product={p} onStock={stock.start} />
              ))}
            </ul>
          )}
        </>
      )}
      {stock.ui}
    </>
  )
}
