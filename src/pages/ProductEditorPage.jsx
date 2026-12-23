import { useCallback } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import LoadError from '../components/LoadError'
import Loading from '../components/Loading'
import ProductForm from '../components/ProductForm'
import { createProduct, getProduct, updateProduct } from '../data/api'
import { useLoad } from '../utils/useLoad'

const noProduct = () => Promise.resolve(null)

// Add a product at /products/new, edit one at /products/:id/edit.
export default function ProductEditorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const load = useCallback(() => (id ? getProduct(id) : noProduct()), [id])
  const { data, error, loading, retry } = useLoad(load)

  if (loading) return <Loading />
  if (error) return <LoadError error={error} onRetry={retry} />
  if (id && !data) {
    return (
      <div className="empty">
        <h1>Product not found</h1>
        <Link to="/products">Back to products</Link>
      </div>
    )
  }

  const product = data?.product

  async function save(fields, openingStock) {
    let savedId = product?.id
    if (product) await updateProduct(product.id, fields)
    else savedId = await createProduct(fields, openingStock)
    navigate(`/products/${savedId}`, { replace: true })
  }

  return (
    <>
      <Link to={product ? `/products/${product.id}` : '/products'} className="back">
        ← {product ? product.name : 'Products'}
      </Link>
      <h1 className="page-title">{product ? 'Edit product' : 'Add product'}</h1>
      <div className="panel panel-form">
        <ProductForm product={product} onSave={save} onCancel={() => navigate(-1)} />
      </div>
    </>
  )
}
