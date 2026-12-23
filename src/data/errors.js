// Turns Supabase errors into messages a store owner can understand.

const MESSAGES = {
  // Login
  invalid_credentials: 'Wrong email or password.',
  user_already_exists: 'There is already an account with this email. Log in instead.',
  email_exists: 'There is already an account with this email. Log in instead.',
  email_address_invalid: 'Enter a valid email address.',
  validation_failed: 'Enter a valid email address and password.',
  over_request_rate_limit: 'Too many tries. Wait a few minutes and try again.',
  // Database
  '22003': 'That number is too large.',
  '23514': 'Some details aren’t valid. Check them and try again.',
  '42501': 'You don’t have access to this. Try logging in again.',
  PGRST301: 'Your login has expired. Please log in again.',
  PGRST303: 'Your login has expired. Please log in again.',
}

function messageFor(error) {
  // P0001 is a message written in our own database functions, like "Not enough stock. Only 3 left."
  if (error.code === 'P0001') return error.message
  // The message from Supabase says what the password is missing.
  if (error.code === 'weak_password') return error.message
  if (error.code === '23505' && error.message.includes('inventory_products_user_sku_key')) {
    return 'SKU already used. Another of your products has it.'
  }
  if (MESSAGES[error.code]) return MESSAGES[error.code]
  if (/failed to fetch|load failed|networkerror/i.test(error.message)) {
    return 'Can’t reach the server. Check your internet connection and try again.'
  }
  return 'Something went wrong. Please try again.'
}

export function friendlyError(error) {
  return new Error(messageFor(error), { cause: error })
}
