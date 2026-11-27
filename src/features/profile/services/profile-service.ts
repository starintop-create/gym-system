import { getSupabaseClient } from '@/lib/supabase/client'
import type { ProfileRow } from '@/lib/supabase/database.types'
import type { ProfileFormValues } from '../schemas/profile-schema'

const profileColumns = 'id, full_name, phone, avatar_url, account_status, created_at, updated_at'

export async function fetchProfile(userId: string): Promise<ProfileRow | null> {
  const { data, error } = await getSupabaseClient()
    .from('profiles')
    .select(profileColumns)
    .eq('id', userId)
    .maybeSingle()

  if (error) throw error
  return data
}

export async function saveProfile(userId: string, values: ProfileFormValues) {
  const { data, error } = await getSupabaseClient()
    .from('profiles')
    .update(values)
    .eq('id', userId)
    .select(profileColumns)
    .single()

  if (error) throw error
  return data
}
