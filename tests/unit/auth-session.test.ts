import type { AuthChangeEvent, Session } from '@supabase/supabase-js'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { observeAuthSession, type AuthApi } from '../../src/lib/auth/observe-session.js'

const restoredSession: Session = {
  access_token: 'test-access-token',
  refresh_token: 'test-refresh-token',
  token_type: 'bearer',
  expires_in: 3600,
  user: {
    id: 'd8dc9e15-589b-4aa3-8a3c-75e1b4e918a3',
    aud: 'authenticated',
    role: 'authenticated',
    email: 'member@example.com',
    app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: {},
    created_at: '2026-01-01T00:00:00.000Z',
  },
}

function createAuthApi(session: Session | null) {
  let listener: ((event: AuthChangeEvent, session: Session | null) => void) | undefined
  const unsubscribe = vi.fn()
  const auth: AuthApi = {
    getSession: vi.fn(async () => ({
      data: { session },
      error: null,
    })),
    onAuthStateChange: vi.fn((callback) => {
      listener = callback
      return { data: { subscription: { unsubscribe } } }
    }),
  }

  return {
    auth,
    unsubscribe,
    emit(event: AuthChangeEvent, nextSession: Session | null) {
      listener?.(event, nextSession)
    },
  }
}

describe('Supabase session restoration', () => {
  beforeEach(() => vi.clearAllMocks())

  it('restores the current session on app initialization', async () => {
    const api = createAuthApi(restoredSession)
    const onSession = vi.fn()
    const onError = vi.fn()
    const dispose = observeAuthSession(api.auth, onSession, onError)

    await vi.waitFor(() => expect(onSession).toHaveBeenCalledWith(restoredSession))
    expect(onError).not.toHaveBeenCalled()
    dispose()
    expect(api.unsubscribe).toHaveBeenCalledOnce()
  })

  it('prefers a newer auth event over a stale initialization response and cleans up', async () => {
    const api = createAuthApi(null)
    const onSession = vi.fn()
    const onError = vi.fn()
    const dispose = observeAuthSession(api.auth, onSession, onError)

    api.emit('SIGNED_IN', restoredSession)
    await Promise.resolve()
    expect(onSession).toHaveBeenCalledTimes(1)
    expect(onSession).toHaveBeenLastCalledWith(restoredSession, 'SIGNED_IN')

    dispose()
    api.emit('SIGNED_OUT', null)
    expect(onSession).toHaveBeenCalledTimes(1)
    expect(api.unsubscribe).toHaveBeenCalledOnce()
  })
})
