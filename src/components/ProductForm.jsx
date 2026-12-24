import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CATEGORIES } from '../utils/categories'
import { formatMoney, parseMoney, plainDollars } from '../utils/money'
import { parseWholeNumber } from '../utils/numbers'
import Field from './Field'

function startValues(product) {
  if (!product) {
    return { name: '', sku: '', category: '', supplier: '', cost: '', price: '', low: '5', opening: '0' }
  }
  return {
    name: product.name,
    sku: product.sku ?? '',
    category: product.category,
    supplier: product.supplier ?? '',
    cost: plainDollars(product.cost_cents),
    price: plainDollars(product.price_cents),
    low: String(product.low_stock_level),
  }
}

// Add form when `product` is missing, edit form otherwise. Only the add form has opening stock;
// the edit form shows the current stock as text, because it only changes through the product page.
// `onSave(fields, openingStock)` must throw to show an error.
export default function ProductForm({ product, onSave, onCancel }) {
  const isNew = !product
  const [values, setValues] = useState(() => startValues(product))
  const [errors, setErrors] = useState({})
  const [saveError, setSaveError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (key) => (event) => setValues({ ...values, [key]: event.target.value })

  const cost = parseMoney(values.cost)
  const price = parseMoney(values.price)
  const belowCost = cost !== null && price !== null && price < cost

  function validate() {
    const found = {}
    if (!values.name.trim()) found.name = 'Enter a name.'
    if (!values.category) found.category = 'Pick a category.'
    if (cost === null) found.cost = 'Enter a price like 2.49.'
    if (price === null) found.price = 'Enter a price like 3.99.'
    if (parseWholeNumber(values.low) === null) found.low = 'Enter a whole number, 0 or more.'
    if (isNew && parseWholeNumber(values.opening) === null) found.opening = 'Enter a whole number, 0 or more.'
    return found
  }

  async function submit(event) {
    event.preventDefault()
    setSaveError('')
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length > 0) return
    setBusy(true)
    try {
      await onSave(
        {
          name: values.name,
          sku: values.sku,
          category: values.category,
          supplier: values.supplier,
          cost_cents: cost,
          price_cents: price,
          low_stock_level: parseWholeNumber(values.low),
        },
        isNew ? parseWholeNumber(values.opening) : 0,
      )
    } catch (problem) {
      setSaveError(problem.message)
      setBusy(false)
    }
  }

  const error = (key) => errors[key] && <span className="field-error">{errors[key]}</span>

  return (
    <form className="form-grid" onSubmit={submit} noValidate>
      <Field label="Name" wide>
        <input type="text" value={values.name} onChange={set('name')} maxLength={120} aria-invalid={!!errors.name} />
        {error('name')}
      </Field>
      <Field label="SKU (optional)" hint="Saved in capitals. Must be unique.">
        <input type="text" value={values.sku} onChange={set('sku')} maxLength={40} />
      </Field>
      <Field label="Category">
        <select value={values.category} onChange={set('category')} aria-invalid={!!errors.category}>
          <option value="" disabled>
            Pick one
          </option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        {error('category')}
      </Field>
      <Field label="Supplier (optional)" wide>
        <input type="text" value={values.supplier} onChange={set('supplier')} maxLength={120} />
      </Field>
      <Field label="Cost price ($)">
        <input type="text" inputMode="decimal" value={values.cost} onChange={set('cost')} aria-invalid={!!errors.cost} />
        {error('cost')}
      </Field>
      <Field label="Sell price ($)">
        <input type="text" inputMode="decimal" value={values.price} onChange={set('price')} aria-invalid={!!errors.price} />
        {error('price')}
      </Field>
      {belowCost && (
        <p className="warning field-wide" role="status">
          The sell price is below cost: you lose {formatMoney(cost - price)} on each one. You can still save.
        </p>
      )}
      <Field label="Low-stock level" hint="Show a warning when stock is at or below this number.">
        <input type="text" inputMode="numeric" value={values.low} onChange={set('low')} aria-invalid={!!errors.low} />
        {error('low')}
      </Field>
      {!isNew && (
        <div className="current-stock">
          <span className="number">Current stock: {product.quantity}</span>
          <Link to={`/products/${product.id}`}>Update stock</Link>
        </div>
      )}
      {isNew && (
        <Field label="Opening stock" hint="How many you have now. Later changes go through Sold, Received or Correction.">
          <input
            type="text"
            inputMode="numeric"
            value={values.opening}
            onChange={set('opening')}
            aria-invalid={!!errors.opening}
          />
          {error('opening')}
        </Field>
      )}
      {saveError && <p className="error field-wide" role="alert">{saveError}</p>}
      <div className="form-actions field-wide">
        <button type="button" className="button" onClick={onCancel}>
          Cancel
        </button>
        <button className="button button-primary" disabled={busy}>
          {busy ? 'Saving…' : isNew ? 'Add product' : 'Save changes'}
        </button>
      </div>
    </form>
  )
}
