import { createClient } from '@supabase/supabase-js'

// Only api.js imports this. Both values come from .env.local (or Vercel's settings).
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
)
