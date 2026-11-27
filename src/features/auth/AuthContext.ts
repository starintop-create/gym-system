import { createContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import type { ProfileRow } from '@/lib/supabase/database.types'

export interface AuthContextValue {
  session: Session | null
  user: User | null
  profile: ProfileRow | null
  permissions: ReadonlySet<string>
  isReady: boolean
  isLoading: boolean
  isConfigured: boolean
  sessionError: boolean
  profileError: boolean
  permissionsError: boolean
  isOwner: boolean
  isRecoverySession: boolean
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
