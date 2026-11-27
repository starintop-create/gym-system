import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

let supabaseClient: SupabaseClient<Database> | undefined

export class SupabaseConfigurationError extends Error {
  constructor() {
    super('Supabase is not configured.')
    this.name = 'SupabaseConfigurationError'
  }
}

export function getSupabaseClient(): SupabaseClient<Database> {
  if (supabaseClient) {
    return supabaseClient
  }

  const url = import.meta.env.VITE_SUPABASE_URL
  const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
    || import.meta.env.VITE_SUPABASE_ANON_KEY

  if (!url || !publishableKey) {
    throw new SupabaseConfigurationError()
  }

  supabaseClient = createClient<Database>(url, publishableKey)
  return supabaseClient
}
