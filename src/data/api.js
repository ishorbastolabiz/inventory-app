// The only file that reads or saves data. Everything goes to Supabase.
//
// Quantity and history are only changed by the database functions in supabase/setup.sql, which
// also enforce the rules (never below 0, undo only the latest change, only your own products).
import { normalizeSku } from '../utils/sku'
import { friendlyError } from './errors'
import { supabase } from './supabase'

const PAGE_SIZE = 1000

// Waits for a Supabase call. Returns its data, or throws an error with a clear message.
async function run(call) {
  const { data, error } = await call
  if (error) throw friendlyError(error)
  return data
}

// Supabase returns at most 1000 rows per call, so this asks again until it has them all.
// `makeQuery` must build a new query with { count: 'exact' } and a fixed order.
async function fetchAll(makeQuery) {
  const rows = []
  while (true) {
    const { data, count, error } = await makeQuery().range(rows.length, rows.length + PAGE_SIZE - 1)
    if (error) throw friendlyError(error)
    rows.push(...data)
    if (data.length === 0 || rows.length >= count) return rows
  }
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

// Login

// Calls back with the user's id (null when logged out), now and whenever it changes.
// Returns a function that stops watching.
export function watchSession(callback) {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session?.user.id ?? null)
  })
  return () => data.subscription.unsubscribe()
}

export async function signIn(email, password) {
  await run(supabase.auth.signInWithPassword({ email: email.trim(), password }))
}

export async function signUp(email, password) {
  const { session } = await run(supabase.auth.signUp({ email: email.trim(), password }))
  // Only happens if "Confirm email" is turned on in Supabase.
  if (!session) throw new Error('Check your email to confirm your account, then log in.')
}

// "local" logs out this browser only. The default would log the user out everywhere, including
// the other apps that share this Supabase project.
export async function signOut() {
  await run(supabase.auth.signOut({ scope: 'local' }))
}

// Products

export function listProducts() {
  return fetchAll(() => supabase.from('inventory_products').select('*', { count: 'exact' }).order('id'))
}

// Returns { product, history } with history newest first, or null if the product doesn't exist.
export async function getProduct(id) {
  // "22P02" means the id in the address isn't a real id, so there is no such product.
  const { data: product, error } = await supabase
    .from('inventory_products')
    .select('*')
    .eq('id', id)
    .maybeSingle()
  if (error && error.code !== '22P02') throw friendlyError(error)
  if (!product) return null

  const history = await fetchAll(() =>
    supabase
      .from('inventory_stock_changes')
      .select('*', { count: 'exact' })
      .eq('product_id', id)
      .order('id', { ascending: false }),
  )
  return { product, history }
}

// Saves the product and, if opening stock is above 0, its "Opening stock" entry together.
// Returns the new product's id.
export function createProduct(fields, openingStock) {
  const clean = cleanFields(fields)
  return run(
    supabase.rpc('inventory_create_product', {
      p_name: clean.name,
      p_sku: clean.sku,
      p_category: clean.category,
      p_supplier: clean.supplier,
      p_cost_cents: clean.cost_cents,
      p_price_cents: clean.price_cents,
      p_low_stock_level: clean.low_stock_level,
      p_opening_stock: openingStock,
    }),
  )
}

export async function updateProduct(id, fields) {
  const updated = await run(
    supabase.from('inventory_products').update(cleanFields(fields)).eq('id', id).select('id'),
  )
  if (updated.length === 0) throw new Error('This product no longer exists.')
}

// Deletes the product and its whole history.
export async function deleteProduct(id) {
  await run(supabase.from('inventory_products').delete().eq('id', id))
}

// Stock changes. Each returns the new history entry.

// type is "sold" or "received"; amount is a whole number above 0.
export function recordStockChange(productId, type, amount, note) {
  const name = type === 'sold' ? 'inventory_record_sold' : 'inventory_record_received'
  return run(supabase.rpc(name, { p_product_id: productId, p_amount: amount, p_note: note }))
}

// The user enters what they counted; the database works out and saves the difference.
export function recordCorrection(productId, countedQuantity, note) {
  return run(
    supabase.rpc('inventory_record_correction', {
      p_product_id: productId,
      p_counted: countedQuantity,
      p_note: note,
    }),
  )
}

// Reverses an entry, if it is still the product's latest and is a type that can be undone.
export function undoChange(changeId) {
  return run(supabase.rpc('inventory_undo_change', { p_change_id: changeId }))
}
