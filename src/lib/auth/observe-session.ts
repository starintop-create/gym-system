import type { AuthChangeEvent, Session } from '@supabase/supabase-js'

export type AuthApi = {
  getSession: () => Promise<{ data: { session: Session | null }; error: Error | null }>
  onAuthStateChange: (
    callback: (event: AuthChangeEvent, session: Session | null) => void,
  ) => { data: { subscription: { unsubscribe: () => void } } }
}

function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error('Session restoration failed.')
}

export function observeAuthSession(
  auth: AuthApi,
  onSession: (session: Session | null, event?: AuthChangeEvent) => void,
  onError: (error: Error) => void,
) {
  let isActive = true
  let authEventRevision = 0

  const { data: { subscription } } = auth.onAuthStateChange(
    (_event: AuthChangeEvent, session) => {
      authEventRevision += 1
      if (isActive) onSession(session, _event)
    },
  )

  const initialRevision = authEventRevision
  void auth.getSession()
    .then(({ data, error }) => {
      if (!isActive || authEventRevision !== initialRevision) return
      if (error) {
        onError(error)
        return
      }
      onSession(data.session)
    })
    .catch((error: unknown) => {
      if (isActive && authEventRevision === initialRevision) onError(toError(error))
    })

  return () => {
    isActive = false
    subscription.unsubscribe()
  }
}
