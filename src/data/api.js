// The only file that reads or saves data. FOR NOW IT USES FAKE DATA kept in memory: changes are
// lost when the page reloads. Later each function is swapped for a Supabase call with the same
// name, inputs and result, so the screens don't change.
//
// The checks here (quantity never below 0, undo only the latest entry, unique SKU) copy what the
// database functions will enforce.
import { normalizeSku } from '../utils/sku'
import { UNDOABLE_TYPES } from '../utils/history'
import { fakeProducts } from './fakeData'

const DAY_MS = 24 * 60 * 60 * 1000
const SESSION_KEY = 'inventory-fake-session'

// A short wait, so loading states show up like they will with a real server.
const wait = () => new Promise((resolve) => setTimeout(resolve, 150))
const newId = () => crypto.randomUUID()

// Builds the in-memory "tables" from fakeData.js.
function seed() {
  const products = []
  const changes = []
  for (const { history, ...fields } of fakeProducts) {
    const id = newId()
    let quantity = 0
    for (const [index, [type, change, daysAgo, note]] of history.entries()) {
      quantity += change
      changes.push({
        id: newId(),
        product_id: id,
        type,
        change,
        quantity_after: quantity,
        note,
        reverses_id: null,
        // Entries on the same day are a minute apart, so their order stays clear.
        created_at: new Date(Date.now() - daysAgo * DAY_MS - (history.length - index) * 60000).toISOString(),
      })
    }
    products.push({
      ...fields,
      id,
      sku: normalizeSku(fields.sku),
      supplier: fields.supplier || null,
      quantity,
      created_at: changes.find((c) => c.product_id === id).created_at,
    })
  }
  return { products, changes }
}

const db = seed()

function findProduct(id) {
  const product = db.products.find((p) => p.id === id)
  if (!product) throw new Error('This product no longer exists.')
  return product
}

// Newest first.
function historyOf(productId) {
  return db.changes
    .filter((c) => c.product_id === productId)
    .toSorted((a, b) => b.created_at.localeCompare(a.created_at))
}

function checkSkuIsFree(sku, exceptId) {
  if (sku && db.products.some((p) => p.sku === sku && p.id !== exceptId)) {
    throw new Error(`Another product already uses the SKU ${sku}.`)
  }
}

// Saves one history entry and the new quantity together.
function addChange(product, type, change, note, reversesId = null) {
  const quantity = product.quantity + change
  if (quantity < 0) throw new Error(`Only ${product.quantity} in stock.`)
  const entry = {
    id: newId(),
    product_id: product.id,
    type,
    change,
    quantity_after: quantity,
    note: note?.trim() ?? '',
    reverses_id: reversesId,
    created_at: new Date().toISOString(),
  }
  db.changes.push(entry)
  product.quantity = quantity
  return { ...entry }
}

// Only the product fields a form may set. Quantity is never one of them.
function cleanFields(fields) {
  return {
    name: fields.name.trim(),
    sku: normalizeSku(fields.sku),
    category: fields.category,
    supplier: fields.supplier?.trim() || null,
    cost_cents: fields.cost_cents,
    price_cents: fields.price_cents,
    low_stock_level: fields.low_stock_level,
  }
}

// Login (any email and password work for now)

let sessionListeners = []

function currentUserId() {
  return localStorage.getItem(SESSION_KEY)
}

function setSession(userId) {
  if (userId) localStorage.setItem(SESSION_KEY, userId)
  else localStorage.removeItem(SESSION_KEY)
  for (const listener of sessionListeners) listener(userId)
}

// Calls back with the user's id (null when logged out), now and whenever it changes.
// Returns a function that stops watching.
export function watchSession(callback) {
  sessionListeners.push(callback)
  callback(currentUserId())
  return () => {
    sessionListeners = sessionListeners.filter((listener) => listener !== callback)
  }
}

export async function signIn(email) {
  await wait()
  setSession(email.trim().toLowerCase())
}

export async function signUp(email) {
  await wait()
  setSession(email.trim().toLowerCase())
}

export async function signOut() {
  await wait()
  setSession(null)
}

// Products

export async function listProducts() {
  await wait()
  return db.products.map((p) => ({ ...p }))
}

// Returns { product, history } with history newest first, or null if the product doesn't exist.
export async function getProduct(id) {
  await wait()
  const product = db.products.find((p) => p.id === id)
  if (!product) return null
  return { product: { ...product }, history: historyOf(id).map((c) => ({ ...c })) }
}

// Saves the product and, if opening stock is above 0, its "Opening stock" entry together.
// Returns the new product's id.
export async function createProduct(fields, openingStock) {
  await wait()
  const clean = cleanFields(fields)
  checkSkuIsFree(clean.sku)
  const product = { ...clean, id: newId(), quantity: 0, created_at: new Date().toISOString() }
  db.products.push(product)
  if (openingStock > 0) addChange(product, 'opening', openingStock, '')
  return product.id
}

export async function updateProduct(id, fields) {
  await wait()
  const product = findProduct(id)
  const clean = cleanFields(fields)
  checkSkuIsFree(clean.sku, id)
  Object.assign(product, clean)
}

// Deletes the product and its whole history.
export async function deleteProduct(id) {
  await wait()
  db.products = db.products.filter((p) => p.id !== id)
  db.changes = db.changes.filter((c) => c.product_id !== id)
}

// Stock changes. Each returns the new history entry.

// type is "sold" or "received"; amount is a whole number above 0.
export async function recordStockChange(productId, type, amount, note) {
  await wait()
  if (!['sold', 'received'].includes(type)) throw new Error('Unknown stock change.')
  if (!Number.isInteger(amount) || amount < 1) throw new Error('Enter a whole number above 0.')
  const product = findProduct(productId)
  return addChange(product, type, type === 'sold' ? -amount : amount, note)
}

// The user enters what they counted; the difference is saved.
export async function recordCorrection(productId, countedQuantity, note) {
  await wait()
  if (!Number.isInteger(countedQuantity) || countedQuantity < 0) {
    throw new Error('Enter a whole number, 0 or more.')
  }
  const product = findProduct(productId)
  const change = countedQuantity - product.quantity
  if (change === 0) throw new Error(`The quantity is already ${countedQuantity}.`)
  return addChange(product, 'correction', change, note)
}

// Reverses an entry, if it is still the product's latest and is a type that can be undone.
export async function undoChange(changeId) {
  await wait()
  const entry = db.changes.find((c) => c.id === changeId)
  if (!entry) throw new Error('This change no longer exists.')
  const product = findProduct(entry.product_id)
  if (historyOf(product.id)[0].id !== changeId) {
    throw new Error('Only the most recent change can be undone.')
  }
  if (!UNDOABLE_TYPES.includes(entry.type)) throw new Error('This entry can’t be undone.')
  return addChange(product, 'undo', -entry.change, '', entry.id)
}
