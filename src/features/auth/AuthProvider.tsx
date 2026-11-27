import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react'
import type { Session } from '@supabase/supabase-js'
import { signOut as signOutService } from './services/auth-service'
import { AuthContext } from './AuthContext'
import { fetchProfile } from '@/features/profile/services/profile-service'
import { getSupabaseClient, SupabaseConfigurationError } from '@/lib/supabase/client'
import { observeAuthSession } from '@/lib/auth/observe-session'

export function AuthProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient()
  const [supabaseClient] = useState(() => {
    try {
      return getSupabaseClient()
    } catch (error) {
      if (error instanceof SupabaseConfigurationError) return null
      throw error
    }
  })
  const [session, setSession] = useState<Session | null>(null)
  const [isReady, setIsReady] = useState(supabaseClient === null)
  const [sessionError, setSessionError] = useState(false)
  const [isRecoverySession, setIsRecoverySession] = useState(
    () => Boolean(supabaseClient) && window.sessionStorage.getItem('gym-system-password-recovery') === 'true',
  )

  useEffect(() => {
    if (!supabaseClient) return

    return observeAuthSession(
      supabaseClient.auth,
      (nextSession, event) => {
        setSession(nextSession)
        setSessionError(false)
        setIsReady(true)
        if (event === 'PASSWORD_RECOVERY') {
          window.sessionStorage.setItem('gym-system-password-recovery', 'true')
          setIsRecoverySession(true)
        }
        if (event === 'SIGNED_IN') {
          window.sessionStorage.removeItem('gym-system-password-recovery')
          setIsRecoverySession(false)
        }
        if (event === 'SIGNED_OUT' || !nextSession) {
          window.sessionStorage.removeItem('gym-system-password-recovery')
          setIsRecoverySession(false)
        }
        if (!nextSession) queryClient.clear()
      },
      (error) => {
        if (import.meta.env.DEV) {
          console.error('Unable to restore the Supabase session:', error)
        }
        window.sessionStorage.removeItem('gym-system-password-recovery')
        setSession(null)
        setIsRecoverySession(false)
        setSessionError(true)
        setIsReady(true)
      },
    )
  }, [queryClient, supabaseClient])

  const userId = session?.user.id
  const profileQuery = useQuery({
    queryKey: ['auth', 'profile', userId],
    queryFn: () => {
      if (!userId) throw new Error('Authenticated user is required to fetch profile.')
      return fetchProfile(userId)
    },
    enabled: isReady && Boolean(supabaseClient) && Boolean(userId),
  })
  const permissionQuery = useQuery({
    queryKey: ['auth', 'permissions', userId],
    queryFn: async () => {
      const { data, error } = await getSupabaseClient().rpc('get_my_permissions')
      if (error) throw error
      return data.map(({ permission_key }) => permission_key)
    },
    enabled: isReady && Boolean(supabaseClient) && Boolean(userId),
    staleTime: 0,
    refetchOnWindowFocus: 'always',
    refetchOnReconnect: 'always',
  })

  const permissions = useMemo(
    () => new Set(permissionQuery.data ?? []),
    [permissionQuery.data],
  )

  const signOut = useCallback(async () => {
    await signOutService()
    window.sessionStorage.removeItem('gym-system-password-recovery')
    setSession(null)
    queryClient.clear()
  }, [queryClient])

  const value = useMemo(() => ({
    session,
    user: session?.user ?? null,
    profile: profileQuery.data ?? null,
    permissions,
    isReady,
    isLoading: !isReady || (Boolean(userId) && (profileQuery.isPending || permissionQuery.isPending)),
    isConfigured: Boolean(supabaseClient),
    sessionError,
    profileError: profileQuery.isError,
    permissionsError: permissionQuery.isError,
    isOwner: permissions.has('roles.manage'),
    isRecoverySession,
    signOut,
  }), [
    isReady,
    isRecoverySession,
    permissions,
    permissionQuery.isError,
    permissionQuery.isPending,
    profileQuery.data,
    profileQuery.isError,
    profileQuery.isPending,
    session,
    sessionError,
    signOut,
    supabaseClient,
    userId,
  ])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
